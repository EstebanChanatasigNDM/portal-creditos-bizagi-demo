using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations;




namespace Backend.Models;

//  DTO plano que envía Angular 
public class AvanzarCasoRequestDto
{
    [JsonPropertyName("tipoIdentificacion")]
    public int? TipoIdentificacion { get; set; }

    [JsonPropertyName("estadoCivil")]
    public int? EstadoCivil { get; set; }

    [JsonPropertyName("identificacion")]
    public string Identificacion { get; set; } = string.Empty;

    [JsonPropertyName("nombres")]
    public string Nombres { get; set; } = string.Empty;

    [JsonPropertyName("apellidos")]
    public string Apellidos { get; set; } = string.Empty;

    [JsonPropertyName("email")]
    [Required(ErrorMessage = "El correo electrónico es obligatorio.")]
    [EmailAddress(ErrorMessage = "El formato del correo electrónico no es válido.")]
    public string Email { get; set; } = string.Empty;

    [JsonPropertyName("ingresos")]
    public decimal Ingresos { get; set; }

    [JsonPropertyName("egresos")]
    public decimal Egresos { get; set; }

    [JsonPropertyName("total")]
    public decimal Total { get; set; }

    [JsonPropertyName("monto")]
    public decimal Monto { get; set; }

    [JsonPropertyName("plazo")]
    public int Plazo { get; set; }

    [JsonPropertyName("interes")]
    public decimal Interes { get; set; }

    [JsonPropertyName("cuota")]
    public decimal Cuota { get; set; }

    [JsonPropertyName("archivoRespaldo")]
    public ArchivoODataDto? ArchivoRespaldo { get; set; }

    [JsonPropertyName("casoAprobadoAnalista")]
    public bool CasoAprobadoAnalista { get; set; }

    public bool EsAprobadoAprobador { get; set; }
}

//  DTO plano que devuelve al Aprobador al consultar el caso
public class ArchivoRespuestaDto
{
    [JsonPropertyName("fileName")]
    public string FileName { get; set; } = string.Empty;

    [JsonPropertyName("url")]
    public string Url { get; set; } = string.Empty;
}

public class CasoDetalleResponseDto
{
    [JsonPropertyName("numeroCaso")]
    public string NumeroCaso { get; set; } = string.Empty;

    [JsonPropertyName("fechaCreacion")]
    public string? FechaCreacion { get; set; }

    [JsonPropertyName("tipoIdentificacion")]
    public int? TipoIdentificacion { get; set; }

    [JsonPropertyName("estadoCivil")]
    public int? EstadoCivil { get; set; }

    [JsonPropertyName("identificacion")]
    public string Identificacion { get; set; } = string.Empty;

    [JsonPropertyName("nombres")]
    public string Nombres { get; set; } = string.Empty;

    [JsonPropertyName("apellidos")]
    public string Apellidos { get; set; } = string.Empty;
    
    [JsonPropertyName("email")]
    public string Email { get; set; } = string.Empty;

    [JsonPropertyName("ingresos")]
    public decimal Ingresos { get; set; }

    [JsonPropertyName("egresos")]
    public decimal Egresos { get; set; }

    [JsonPropertyName("total")]
    public decimal Total { get; set; }

    [JsonPropertyName("monto")]
    public decimal Monto { get; set; }

    [JsonPropertyName("plazo")]
    public int Plazo { get; set; }

    [JsonPropertyName("interes")]
    public decimal Interes { get; set; }

    [JsonPropertyName("cuota")]
    public decimal Cuota { get; set; }

    [JsonPropertyName("respaldo")]
    public ArchivoRespuestaDto? Respaldo { get; set; }

    [JsonPropertyName("observacionAprobador")]
    public string? ObservacionAprobador { get; set; }

    [JsonPropertyName("resultadoAprobadorCodigo")]
    public int? ResultadoAprobadorCodigo { get; set; }

    [JsonPropertyName("tipoIdentificacionDescripcion")]
    public string? TipoIdentificacionDescripcion { get; set; }


}
public class AprobarCasoRequestDto
{
    [JsonPropertyName("casoAprobado")]
    public bool CasoAprobado { get; set; }

    [JsonPropertyName("observacionAprobador")]
    public string? ObservacionAprobador { get; set; }
}