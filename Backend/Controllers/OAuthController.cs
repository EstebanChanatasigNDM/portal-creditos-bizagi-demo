using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Controllers;

[ApiController]
[Route("api/v1/oauth")]
public class OAuthController : ControllerBase
{
    private const string ScopePermitido = "notificaciones.enviar";
    private const int DuracionSegundos = 900; // 15 minutos

    private readonly BizagiOptions _bizagiOptions;
    private readonly IConfiguration _configuration;
    private readonly ILogger<OAuthController> _logger;

    public OAuthController(
        IOptions<BizagiOptions> bizagiOptions,
        IConfiguration configuration,
        ILogger<OAuthController> logger)
    {
        _bizagiOptions = bizagiOptions.Value;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost("token")]
    [AllowAnonymous]
    [Consumes("application/x-www-form-urlencoded")]
    public IActionResult GenerarToken([FromForm] OAuthTokenRequest request)
    {
        // Estándar OAuth 2.0 (RFC 6749): las respuestas con tokens nunca deben almacenarse en caché
        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";

        if (!string.Equals(request.GrantType?.Trim(), "client_credentials", StringComparison.Ordinal))
        {
            return BadRequest(new
            {
                error = "unsupported_grant_type",
                error_description = "Solo se soporta grant_type=client_credentials."
            });
        }

        if (string.IsNullOrWhiteSpace(request.ClientId) || string.IsNullOrWhiteSpace(request.ClientSecret))
        {
            return Unauthorized(new
            {
                error = "invalid_client",
                error_description = "Credenciales de cliente inválidas."
            });
        }

        var clientIdValido = SonIgualesTiempoConstante(request.ClientId.Trim(), _bizagiOptions.ClientId.Trim());
        var clientSecretValido = SonIgualesTiempoConstante(request.ClientSecret.Trim(), _bizagiOptions.ClientSecret.Trim());

        if (!clientIdValido || !clientSecretValido)
        {
            //nunca registrar el client_id ni el client_secret enviados
            _logger.LogWarning("Intento fallido de autenticación OAuth 2.0 M2M.");
            return Unauthorized(new
            {
                error = "invalid_client",
                error_description = "Credenciales de cliente inválidas."
            });
        }

        var scopeSolicitado = string.IsNullOrWhiteSpace(request.Scope)
            ? ScopePermitido
            : request.Scope.Trim();

        if (!string.Equals(scopeSolicitado, ScopePermitido, StringComparison.Ordinal))
        {
            return BadRequest(new
            {
                error = "invalid_scope",
                error_description = $"Scope no permitido. Scope válido: {ScopePermitido}."
            });
        }

        var token = ConstruirJwt(scopeSolicitado);

        _logger.LogInformation("Token OAuth 2.0 M2M emitido correctamente para scope {Scope}.", scopeSolicitado);

        return Ok(new OAuthTokenResponse
        {
            AccessToken = token,
            TokenType = "Bearer",
            ExpiresIn = DuracionSegundos,
            Scope = scopeSolicitado
        });
    }

    private string ConstruirJwt(string scope)
    {
        var jwtKey = _configuration["Jwt:Key"]!;
        var issuer = _configuration["Jwt:Issuer"];
        var audience = _configuration["Jwt:Audience"];

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, "bizagi-m2m"),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim("scope", scope)
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: DateTime.UtcNow.AddSeconds(DuracionSegundos),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static bool SonIgualesTiempoConstante(string valorRecibido, string valorEsperado)
    {
        // Aplicar SHA-256 antes de comparar garantiza que ambos arreglos tengan 32 bytes
        // y evita filtrar información por longitud o tiempo de respuesta
        var hashRecibido = SHA256.HashData(Encoding.UTF8.GetBytes(valorRecibido));
        var hashEsperado = SHA256.HashData(Encoding.UTF8.GetBytes(valorEsperado));
        return CryptographicOperations.FixedTimeEquals(hashRecibido, hashEsperado);
    }
}