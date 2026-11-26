namespace Backend.Models;

public record LoginRequest(string Usuario, string Password);
public record LoginResponse(string Token, string Rol, string Usuario);
public record CrearCasoResponse(bool Exito, string NumeroCaso);