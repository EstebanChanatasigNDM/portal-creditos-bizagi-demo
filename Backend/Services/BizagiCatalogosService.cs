using System.Net.Http.Headers;
using System.Text.Json;
using Backend.Models;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Backend.Services;

public class BizagiCatalogosService
{
    private const string CacheKey = "Bizagi_Parametricas_Cache";
    private static readonly SemaphoreSlim CacheLock = new(1, 1);

    // Nombres técnicos en Bizagi Studio
    public const string EntidadTipoIdentificacion = "DemoTipoIdentificacion";
    public const string EntidadEstadoCivil = "DemoEstadoCivil";

    // Mapa XPath del caso
    private static readonly Dictionary<string, string> XPathsParametricas = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Credito.Cliente.TipoIdentificacion"] = EntidadTipoIdentificacion,
        ["Credito.Cliente.EstadoCivil"] = EntidadEstadoCivil
    };

    private readonly HttpClient _http;
    private readonly BizagiAuthService _authService;
    private readonly BizagiOptions _options;
    private readonly IMemoryCache _cache;

    public BizagiCatalogosService(
        HttpClient http,
        BizagiAuthService authService,
        IOptions<BizagiOptions> options,
        IMemoryCache cache)
    {
        _http = http;
        _authService = authService;
        _options = options.Value;
        _cache = cache;
    }

    public async Task<CatalogosResponseDto> ObtenerCatalogosParaFrontAsync()
    {
        var diccionario = await ObtenerDiccionarioCacheAsync();

        return new CatalogosResponseDto
        {
            TiposIdentificacion = MapearOpciones(diccionario, EntidadTipoIdentificacion),
            EstadosCiviles = MapearOpciones(diccionario, EntidadEstadoCivil)
        };
    }

    /// <summary>
    /// Recibe los startParameters enviados desde Angular (con Codigo de negocio)
    /// y reemplaza en RAM el value de las paramétricas por su GUID interno de Bizagi.
    /// </summary>
    public async Task TraducirParametricasEnStartParametersAsync(List<StartParameterDto> startParameters)
    {
        if (startParameters is null || startParameters.Count == 0)
            return;

        var diccionario = await ObtenerDiccionarioCacheAsync();

        foreach (var param in startParameters)
        {
            if (param.Value is null || !XPathsParametricas.TryGetValue(param.Xpath, out var nombreEntidad))
                continue;

            if (!IntentarExtraerCodigo(param.Value, out var codigoNegocio))
                continue;

            if (!diccionario.TryGetValue(nombreEntidad, out var filas))
                throw new InvalidOperationException($"La paramétrica '{nombreEntidad}' no está cargada.");

            var registro = filas.FirstOrDefault(x => x.Codigo == codigoNegocio)
                ?? throw new KeyNotFoundException(
                    $"No existe el código '{codigoNegocio}' en la paramétrica '{nombreEntidad}'.");
            param.Value = registro.IdBizagi;
        }
    }

    public void InvalidarCache() => _cache.Remove(CacheKey);

    private async Task<Dictionary<string, List<ParametricaCacheItem>>> ObtenerDiccionarioCacheAsync()
    {
        if (_cache.TryGetValue(CacheKey, out Dictionary<string, List<ParametricaCacheItem>>? cached) && cached is not null)
            return cached;

        await CacheLock.WaitAsync();
        try
        {
            if (_cache.TryGetValue(CacheKey, out cached) && cached is not null)
                return cached;

            var token = await _authService.ObtenerTokenAsync();
            var baseUrl = _options.BaseUrl.TrimEnd('/');

            // 1. Obtener metadatos de entidades para descubrir el GUID de cada tabla por nombre
            var metadata = await GetJsonAsync<ODataEntitiesResponse>($"{baseUrl}/odata/data/entities", token);
            var nombresRequeridos = new[] { EntidadTipoIdentificacion, EntidadEstadoCivil };

            var tareas = nombresRequeridos.Select(async nombre =>
            {
                var entidad = metadata.Value.FirstOrDefault(e =>
                    string.Equals(e.Name, nombre, StringComparison.OrdinalIgnoreCase))
                    ?? throw new InvalidOperationException($"No se encontró la entidad '{nombre}' en Bizagi OData.");

                var valoresUrl = $"{baseUrl}/odata/data/entities({entidad.Id})/values";
                var respuestaValores = await GetJsonAsync<ODataEntityValuesResponse>(valoresUrl, token);

                var items = ParsearFilasActivas(respuestaValores.Value);
                return (Nombre: nombre, Items: items);
            });

            var resultados = await Task.WhenAll(tareas);
            var nuevoDiccionario = resultados.ToDictionary(
                r => r.Nombre,
                r => r.Items,
                StringComparer.OrdinalIgnoreCase);

            var horasCache = _options.CacheCatalogosHoras > 0 ? _options.CacheCatalogosHoras : 12;
            _cache.Set(CacheKey, nuevoDiccionario, TimeSpan.FromHours(horasCache));
            return nuevoDiccionario;
        }
        finally
        {
            CacheLock.Release();
        }
    }

    private static List<ParametricaCacheItem> ParsearFilasActivas(List<ODataEntityRow> filas)
    {
        var lista = new List<ParametricaCacheItem>();

        foreach (var fila in filas)
        {
            var pDisabled = fila.Parameters.FirstOrDefault(p =>
                p.Xpath.Equals("dsbl", StringComparison.OrdinalIgnoreCase) ||
                p.Xpath.Equals("Disabled", StringComparison.OrdinalIgnoreCase));

            if (pDisabled is not null && pDisabled.Value.ValueKind == JsonValueKind.True)
                continue; // Descarta registros deshabilitados en Bizagi

            var pCodigo = fila.Parameters.FirstOrDefault(p =>
                p.Xpath.Equals("Codigo", StringComparison.OrdinalIgnoreCase));
            var pDescripcion = fila.Parameters.FirstOrDefault(p =>
                p.Xpath.Equals("Descripcion", StringComparison.OrdinalIgnoreCase));

            if (pCodigo is null || pDescripcion is null)
                continue;

            int codigo = pCodigo.Value.ValueKind == JsonValueKind.Number
                ? pCodigo.Value.GetInt32()
                : int.Parse(pCodigo.Value.GetString() ?? "0");

            string descripcion = pDescripcion.Value.GetString() ?? string.Empty;

            lista.Add(new ParametricaCacheItem
            {
                IdBizagi = fila.Id,
                Codigo = codigo,
                Descripcion = descripcion
            });
        }

        return lista.OrderBy(x => x.Codigo).ToList();
    }
    private static List<CatalogoOpcionDto> MapearOpciones(Dictionary<string, List<ParametricaCacheItem>> diccionario, string nombreEntidad)
    {
        if (!diccionario.TryGetValue(nombreEntidad, out var items))
            return new List<CatalogoOpcionDto>();

        return items
            .Select(x => new CatalogoOpcionDto { Codigo = x.Codigo, Descripcion = x.Descripcion })
            .ToList();
    }

    private static bool IntentarExtraerCodigo(object rawValue, out int codigo)
    {
        codigo = 0;
        if (rawValue is int i) { codigo = i; return true; }
        if (rawValue is JsonElement je)
        {
            if (je.ValueKind == JsonValueKind.Number && je.TryGetInt32(out codigo)) return true;
            if (je.ValueKind == JsonValueKind.String && int.TryParse(je.GetString(), out codigo)) return true;
            return false;
        }
        return int.TryParse(rawValue.ToString(), out codigo);
    }

    private async Task<T> GetJsonAsync<T>(string url, string token) where T : new()
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, url);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        using var res = await _http.SendAsync(req);
        res.EnsureSuccessStatusCode();

        var json = await res.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<T>(json) ?? new T();
    }
}