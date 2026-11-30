namespace Backend.Models;

public class CorreoOptions
{
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 1025;
    public bool UsarSsl { get; set; } = false;
    public bool RequiereAutenticacion { get; set; } = false;
    public string Usuario { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string RemitenteNombre { get; set; } = string.Empty;
    public string RemitenteCorreo { get; set; } = string.Empty;
}