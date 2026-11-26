using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Backend.Models;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Backend.Services;

public class BizagiAuthService
{
    private const string CacheKey = "BIZAGI_ACCESS_TOKEN";
    private readonly HttpClient _http;
    private readonly IMemoryCache _cache;
    private readonly BizagiOptions _options;

    public BizagiAuthService(HttpClient http, IMemoryCache cache, IOptions<BizagiOptions> options)
    {
        _http = http;
        _cache = cache;
        _options = options.Value;
    }

    public async Task<string> ObtenerTokenAsync()
    {
        if (_cache.TryGetValue(CacheKey, out string? tokenVigente) && !string.IsNullOrEmpty(tokenVigente))
        {
            return tokenVigente;
        }

        var url = $"{_options.BaseUrl.TrimEnd('/')}/oauth2/server/token";
        var credenciales = Convert.ToBase64String(
            Encoding.UTF8.GetBytes($"{_options.ClientId}:{_options.ClientSecret}")
        );

        using var request = new HttpRequestMessage(HttpMethod.Post, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", credenciales);
        request.Content = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["grant_type"] = "client_credentials",
            ["scope"] = "api"
        });

        var response = await _http.SendAsync(request);
        if (!response.IsSuccessStatusCode)
        {
            var detalleError = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Bizagi Token Error ({(int)response.StatusCode}): {detalleError}");
        }

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var accessToken = doc.RootElement.GetProperty("access_token").GetString()!;
        var expiresIn = doc.RootElement.TryGetProperty("expires_in", out var exp) ? exp.GetInt32() : 300;

        // Margen de seguridad de 30 segundos antes de expirar
        var duracion = TimeSpan.FromSeconds(Math.Max(30, expiresIn - 30));
        _cache.Set(CacheKey, accessToken, duracion);

        return accessToken;
    }

    public void InvalidarToken() => _cache.Remove(CacheKey);
}