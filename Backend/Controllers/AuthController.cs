using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IConfiguration _config;

    public AuthController(IConfiguration config) => _config = config;

    [HttpPost("login")]
    public ActionResult<LoginResponse> Login([FromBody] LoginRequest req)
    {
        // Validación inicial (luego puedes conectarlo a BD o Active Directory)
        string? rol = (req.Usuario.Trim().ToLower(), req.Password) switch
        {
            ("analista", "1") => "ANALISTA",
            ("aprobador", "1") => "APROBADOR",
            _ => null
        };

        if (rol is null)
            return Unauthorized(new { mensaje = "Credenciales inválidas." });

        var claims = new[]
        {
            new Claim(ClaimTypes.Name, req.Usuario.Trim()),
            new Claim(ClaimTypes.Role, rol)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: creds
        );

        return Ok(new LoginResponse(
            new JwtSecurityTokenHandler().WriteToken(token),
            rol,
            req.Usuario.Trim()
        ));
    }
}