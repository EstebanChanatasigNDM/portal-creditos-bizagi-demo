using System.ComponentModel.DataAnnotations;

namespace Backend.Models;

public class NotificacionRequest
{
    [Required(ErrorMessage = "El IdCaso es obligatorio.")]
    public string IdCaso { get; set; } = string.Empty;

    [Required(ErrorMessage = "El destinatario es obligatorio.")]
    [EmailAddress(ErrorMessage = "El formato del correo destinatario no es válido.")]
    public string Destinatario { get; set; } = string.Empty;

    [Required(ErrorMessage = "La identificación es obligatoria.")]
    public string Identificacion { get; set; } = string.Empty;

    //Datos de negocio 
    public string? Nombres { get; set; }
    public string? Apellidos { get; set; }
    public decimal? Ingresos { get; set; }
    public decimal? Egresos { get; set; }
    public decimal? Total { get; set; }
}