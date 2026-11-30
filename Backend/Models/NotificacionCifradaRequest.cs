using System.ComponentModel.DataAnnotations;

namespace Backend.Models;

public class NotificacionCifradaRequest
{
    [Required(ErrorMessage = "El idCaso es obligatorio.")]
    public string IdCaso { get; set; } = string.Empty;

    [Required(ErrorMessage = "El vector de inicialización (iv) es obligatorio.")]
    public string Iv { get; set; } = string.Empty;

    [Required(ErrorMessage = "El contenido cifrado (ciphertext) es obligatorio.")]
    public string Ciphertext { get; set; } = string.Empty;

    [Required(ErrorMessage = "El tag de autenticación (tag) es obligatorio.")]
    public string Tag { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(ANALISTA|APROBADOR)$", ErrorMessage = "La etapa debe ser ANALISTA o APROBADOR.")]
    public string Etapa { get; set; } = string.Empty;

    [Required(ErrorMessage = "El campo aprobado es obligatorio.")]
    public bool? Aprobado { get; set; }
}