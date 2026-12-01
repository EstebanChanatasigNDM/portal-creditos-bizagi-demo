using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Backend.Models;
using Microsoft.Extensions.Options;

namespace Backend.Services;

public class BizagiService
{
    private readonly HttpClient _http;
    private readonly BizagiAuthService _authService;
    private readonly BizagiOptions _options;
    private readonly BizagiCatalogosService _catalogosService;


    public BizagiService(HttpClient http, BizagiAuthService authService, IOptions<BizagiOptions> options, BizagiCatalogosService catalogosService)
    {
        _http = http;
        _authService = authService;
        _options = options.Value;
        _catalogosService = catalogosService;

    }

    public async Task<string> CrearCasoAsync()
    {
        var response = await EjecutarStartAsync();

        // Si Bizagi responde 401, limpia caché de token y reintenta una sola vez
        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            _authService.InvalidarToken();
            response = await EjecutarStartAsync();
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorDetalle = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Error Bizagi ({(int)response.StatusCode}): {errorDetalle}");
        }

        var rawJson = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(rawJson);
        var root = doc.RootElement;

        if (root.ValueKind == JsonValueKind.Number || root.ValueKind == JsonValueKind.String)
            return root.ToString();

        if (root.TryGetProperty("value", out var val))
        {
            if (val.ValueKind == JsonValueKind.Number || val.ValueKind == JsonValueKind.String)
                return val.ToString();

            if (val.ValueKind == JsonValueKind.Object)
            {
                if (val.TryGetProperty("caseNumber", out var nestedCase))
                    return nestedCase.ToString();
                if (val.TryGetProperty("id", out var nestedId))
                    return nestedId.ToString();
            }
        }

        if (root.TryGetProperty("caseNumber", out var caseNumber))
            return caseNumber.ToString();

        if (root.TryGetProperty("id", out var id))
            return id.ToString();

        return rawJson;
    }

    private async Task<HttpResponseMessage> EjecutarStartAsync()
    {
        var token = await _authService.ObtenerTokenAsync();
        var url = $"{_options.BaseUrl.TrimEnd('/')}/odata/data/processes({_options.ProcessId})/start";

        object[] parametrosInicio = string.IsNullOrWhiteSpace(_options.XPathFechaCreacion)
            ? Array.Empty<object>()
            : new object[]
              {
                  new { xpath = _options.XPathFechaCreacion, value = DateTime.Now.ToString("yyyy-MM-dd") }
              };

        var payload = new { startParameters = parametrosInicio };

        using var request = new HttpRequestMessage(HttpMethod.Post, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = new StringContent(
            JsonSerializer.Serialize(payload),
            Encoding.UTF8,
            "application/json"
        );

        return await _http.SendAsync(request);
    }


    public async Task<List<WorkitemDto>> ObtenerWorkitemsAsync(int idCase)
    {
        var response = await EjecutarGetWorkitemsAsync(idCase);

        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            _authService.InvalidarToken();
            response = await EjecutarGetWorkitemsAsync(idCase);
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorDetalle = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Error Bizagi ({(int)response.StatusCode}): {errorDetalle}");
        }

        var rawJson = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(rawJson);

        var lista = new List<WorkitemDto>();
        if (doc.RootElement.TryGetProperty("value", out var valueElement) &&
            valueElement.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in valueElement.EnumerateArray())
            {
                lista.Add(new WorkitemDto
                {
                    Id = item.TryGetProperty("id", out var id) ? id.GetInt32() : 0,
                    TaskName = item.TryGetProperty("taskName", out var tn) ? tn.GetString() : null,
                    DisplayName = item.TryGetProperty("displayName", out var dn) ? dn.GetString() : null,
                    State = item.TryGetProperty("state", out var st) ? st.GetString() : null
                });
            }
        }

        return lista;
    }

    private async Task<HttpResponseMessage> EjecutarGetWorkitemsAsync(int idCase)
    {
        var token = await _authService.ObtenerTokenAsync();
        var url = $"{_options.BaseUrl.TrimEnd('/')}/odata/data/cases({idCase})/workitems";

        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        return await _http.SendAsync(request);
    }
    public async Task<string> AvanzarWorkitemAsync(int idCase, int workitemId, AvanzarCasoRequestDto datos)
    {
        var startParameters = ConstruirStartParameters(idCase, datos);
        var response = await EjecutarNextWorkitemAsync(idCase, workitemId, startParameters);

        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            _authService.InvalidarToken();
            response = await EjecutarNextWorkitemAsync(idCase, workitemId, startParameters);
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorDetalle = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Error Bizagi ({(int)response.StatusCode}): {errorDetalle}");
        }

        return await response.Content.ReadAsStringAsync();
    }

    //avanzar caso
    private async Task<HttpResponseMessage> EjecutarNextWorkitemAsync(
     int idCase,
     int workitemId,
     List<StartParameterDto> startParameters)
    {
        await _catalogosService.TraducirParametricasEnStartParametersAsync(startParameters);
        var token = await _authService.ObtenerTokenAsync();
        var url = $"{_options.BaseUrl.TrimEnd('/')}/odata/data/cases({idCase})/workitems({workitemId})/next";

        // Pasa startParameters 
        var payload = new { startParameters };

        using var request = new HttpRequestMessage(HttpMethod.Post, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = new StringContent(
            JsonSerializer.Serialize(payload),
            Encoding.UTF8,
            "application/json"
        );

        return await _http.SendAsync(request);
    }

    public async Task<CasoDetalleResponseDto> ObtenerCasoAsync(int idCase)
    {
        var response = await EjecutarGetCasoAsync(idCase);

        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            _authService.InvalidarToken();
            response = await EjecutarGetCasoAsync(idCase);
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorDetalle = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Error Bizagi ({(int)response.StatusCode}): {errorDetalle}");
        }

        var rawJson = await response.Content.ReadAsStringAsync();
        return MapearCasoDetalle(rawJson);
    }

    private async Task<HttpResponseMessage> EjecutarGetCasoAsync(int idCase)
    {
        var token = await _authService.ObtenerTokenAsync();
        var url = $"{_options.BaseUrl.TrimEnd('/')}/odata/data/cases({idCase})";

        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        return await _http.SendAsync(request);
    }

    public async Task<(byte[] Bytes, string ContentType)> DescargarArchivoAsync(string urlArchivo)
    {
        var baseUrl = _options.BaseUrl.TrimEnd('/');
        if (!urlArchivo.StartsWith(baseUrl, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("La URL del archivo no pertenece al servidor de Bizagi configurado.");
        }

        var response = await EjecutarGetArchivoAsync(urlArchivo);

        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            _authService.InvalidarToken();
            response = await EjecutarGetArchivoAsync(urlArchivo);
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorDetalle = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Error al descargar archivo de Bizagi ({(int)response.StatusCode}): {errorDetalle}");
        }

        var bytes = await response.Content.ReadAsByteArrayAsync();
        var contentType = response.Content.Headers.ContentType?.ToString() ?? "application/octet-stream";
        return (bytes, contentType);
    }

    private async Task<HttpResponseMessage> EjecutarGetArchivoAsync(string urlArchivo)
    {
        var token = await _authService.ObtenerTokenAsync();
        using var request = new HttpRequestMessage(HttpMethod.Get, urlArchivo);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await _http.SendAsync(request);
    }

    private static List<StartParameterDto> ConstruirStartParameters(int idCase, AvanzarCasoRequestDto datos)
    {
        var lista = new List<StartParameterDto>
        {
            new() { Xpath = "Credito.Cliente.Apellidos", Value = datos.Apellidos },
            new() { Xpath = "Credito.Cliente.Nombres", Value = datos.Nombres },
            new() { Xpath = "Credito.Cliente.Identificacion", Value = datos.Identificacion },
            new() { Xpath = "Credito.Cliente.SEmail", Value = datos.Email.Trim() },
            new() { Xpath = "Credito.Cliente.Ingresos", Value = datos.Ingresos },
            new() { Xpath = "Credito.Cliente.Egresos", Value = datos.Egresos },
            new() { Xpath = "Credito.Cliente.Total", Value = datos.Total },
            new() { Xpath = "Credito.Cliente.Capacidad.Cuota", Value = datos.Cuota },
            new() { Xpath = "Credito.Cliente.Capacidad.Monto", Value = datos.Monto },
            new() { Xpath = "Credito.Cliente.Capacidad.Interes", Value = datos.Interes },
            new() { Xpath = "Credito.Cliente.Capacidad.Plazo", Value = datos.Plazo },
            new() { Xpath = "Credito.FechaCreacion", Value = DateTime.UtcNow.ToString("O") },
            new() { Xpath = "Credito.NumeroCaso", Value = idCase },
            new() { Xpath = "Credito.BCasoAprobadoAnalista", Value = datos.CasoAprobadoAnalista }
        };

        if (datos.TipoIdentificacion.HasValue)
            lista.Add(new() { Xpath = "Credito.Cliente.TipoIdentificacion", Value = datos.TipoIdentificacion.Value });

        if (datos.EstadoCivil.HasValue)
            lista.Add(new() { Xpath = "Credito.Cliente.EstadoCivil", Value = datos.EstadoCivil.Value });

        if (datos.ArchivoRespaldo is not null)
        {
            lista.Add(new()
            {
                Xpath = "Credito.Cliente.Capacidad.Respaldo",
                Files = new List<ArchivoODataDto> { datos.ArchivoRespaldo }
            });
        }

        return lista;
    }

    //mapear valores para el aprobador
    private static CasoDetalleResponseDto MapearCasoDetalle(string rawJson)
    {
        using var doc = JsonDocument.Parse(rawJson);
        var root = doc.RootElement;

        var parametros = new Dictionary<string, JsonElement>(StringComparer.OrdinalIgnoreCase);
        if (root.TryGetProperty("parameters", out var paramsEl) && paramsEl.ValueKind == JsonValueKind.Array)
        {
            foreach (var p in paramsEl.EnumerateArray())
            {
                if (p.TryGetProperty("xpath", out var xp) && xp.GetString() is string key)
                {
                    parametros[key] = p;
                }
            }
        }

        return new CasoDetalleResponseDto
        {
            NumeroCaso = root.TryGetProperty("caseNumber", out var cn) ? cn.ToString() : string.Empty,
            FechaCreacion = ObtenerString(parametros, "FechaCreacion"),
            TipoIdentificacion = ObtenerIntNullable(parametros, "Cliente.TipoIdentificacion.Codigo"),
            EstadoCivil = ObtenerIntNullable(parametros, "Cliente.EstadoCivil.Codigo"),
            Identificacion = ObtenerString(parametros, "Cliente.Identificacion") ?? string.Empty,
            Email = ObtenerString(parametros, "Cliente.SEmail") ?? string.Empty,
            Nombres = ObtenerString(parametros, "Cliente.Nombres") ?? string.Empty,
            Apellidos = ObtenerString(parametros, "Cliente.Apellidos") ?? string.Empty,
            Ingresos = ObtenerDecimal(parametros, "Cliente.Ingresos"),
            Egresos = ObtenerDecimal(parametros, "Cliente.Egresos"),
            Total = ObtenerDecimal(parametros, "Cliente.Total"),
            Monto = ObtenerDecimal(parametros, "Cliente.Capacidad.Monto"),
            Plazo = ObtenerIntNullable(parametros, "Cliente.Capacidad.Plazo") ?? 0,
            Interes = ObtenerDecimal(parametros, "Cliente.Capacidad.Interes"),
            Cuota = ObtenerDecimal(parametros, "Cliente.Capacidad.Cuota"),
            Respaldo = ObtenerArchivo(parametros, "Cliente.Capacidad.Respaldo"),
            ObservacionAprobador = ObtenerString(parametros, "ObservacionAprobador"),
            ResultadoAprobadorCodigo = ObtenerIntNullable(parametros, "ResultadoAprobador.Codigo"),
            TipoIdentificacionDescripcion = ObtenerString(parametros, "Cliente.TipoIdentificacion.Descripcion"),
        };
    }

    private static string? ObtenerString(Dictionary<string, JsonElement> mapa, string xpath)
    {
        if (!mapa.TryGetValue(xpath, out var p) || !p.TryGetProperty("value", out var v))
            return null;

        return v.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined ? null : v.ToString();
    }

    private static decimal ObtenerDecimal(Dictionary<string, JsonElement> mapa, string xpath)
    {
        if (!mapa.TryGetValue(xpath, out var p) || !p.TryGetProperty("value", out var v))
            return 0m;

        if (v.ValueKind == JsonValueKind.Number && v.TryGetDecimal(out var d)) return d;
        if (v.ValueKind == JsonValueKind.String && decimal.TryParse(v.GetString(), out d)) return d;
        return 0m;
    }

    private static int? ObtenerIntNullable(Dictionary<string, JsonElement> mapa, string xpath)
    {
        if (!mapa.TryGetValue(xpath, out var p) || !p.TryGetProperty("value", out var v))
            return null;

        if (v.ValueKind == JsonValueKind.Number && v.TryGetInt32(out var i)) return i;
        if (v.ValueKind == JsonValueKind.String && int.TryParse(v.GetString(), out i)) return i;
        return null;
    }

    private static ArchivoRespuestaDto? ObtenerArchivo(Dictionary<string, JsonElement> mapa, string xpath)
    {
        if (!mapa.TryGetValue(xpath, out var p) ||
            !p.TryGetProperty("files", out var files) ||
            files.ValueKind != JsonValueKind.Array ||
            files.GetArrayLength() == 0)
        {
            return null;
        }

        var ultimo = files[files.GetArrayLength() - 1];
        return new ArchivoRespuestaDto
        {
            FileName = ultimo.TryGetProperty("fileName", out var fn) ? fn.GetString() ?? string.Empty : string.Empty,
            Url = ultimo.TryGetProperty("url", out var url) ? url.GetString() ?? string.Empty : string.Empty
        };
    }
    public async Task<string> ResolverCasoAprobadorAsync(int idCase, int workitemId, AprobarCasoRequestDto datos)
    {
        var startParameters = new List<StartParameterDto>
        {
            new() { Xpath = "Credito.BCasoAprobado", Value = datos.CasoAprobado }
        };

        var response = await EjecutarNextWorkitemAsync(idCase, workitemId, startParameters);

        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            _authService.InvalidarToken();
            response = await EjecutarNextWorkitemAsync(idCase, workitemId, startParameters);
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorDetalle = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Error Bizagi ({(int)response.StatusCode}): {errorDetalle}");
        }

        return await response.Content.ReadAsStringAsync();
    }
}