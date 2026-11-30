using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text.Json;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api/v1/notificaciones")]
[Authorize(Policy = "NotificacionesEnviar")]
public class NotificacionesController : ControllerBase
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly NotificacionService _notificacionService;
    private readonly AesGcmCryptoService _cryptoService;
    private readonly ILogger<NotificacionesController> _logger;

    public NotificacionesController(
        NotificacionService notificacionService,
        AesGcmCryptoService cryptoService,
        ILogger<NotificacionesController> logger)
    {
        _notificacionService = notificacionService;
        _cryptoService = cryptoService;
        _logger = logger;
    }

    [HttpPost]
    public IActionResult EnviarNotificacion([FromBody] NotificacionCifradaRequest request)
    {
        var trackingId = Guid.NewGuid().ToString("N");
        var idCasoLimpio = request.IdCaso.Trim();
        var etapaLimpia = request.Etapa.Trim().ToUpperInvariant();

        NotificacionRequest? notificacion;

        try
        {
            // 1. Descifrar en memoria verificando el sello (tag) y vinculando idCaso
            var jsonPlano = _cryptoService.Descifrar(
                request.Iv,
                request.Ciphertext,
                request.Tag,
                idCasoLimpio);

            notificacion = JsonSerializer.Deserialize<NotificacionRequest>(jsonPlano, JsonOptions);
        }
        catch (CryptographicException)
        {
            // Error controlado
            _logger.LogWarning(
                "Fallo de descifrado o integridad AES-256-GCM. TrackingId: {TrackingId} | Caso: {IdCaso}",
                trackingId,
                idCasoLimpio);

            return BadRequest(new
            {
                trackingId,
                mensaje = "No se pudo verificar o descifrar la carga útil de la solicitud."
            });
        }
        catch (JsonException)
        {
            _logger.LogWarning(
                "El contenido descifrado no tiene un formato JSON válido. TrackingId: {TrackingId} | Caso: {IdCaso}",
                trackingId,
                idCasoLimpio);

            return BadRequest(new
            {
                trackingId,
                mensaje = "El contenido de la solicitud no tiene un formato válido."
            });
        }

        if (notificacion is null)
        {
            return BadRequest(new
            {
                trackingId,
                mensaje = "El contenido de la solicitud está vacío."
            });
        }

        // 2. Reconstruir metadatos desde el sobre autenticado y validar el modelo completo
        notificacion.IdCaso = idCasoLimpio;
        notificacion.Etapa = etapaLimpia;
        notificacion.Aprobado = request.Aprobado;

        var erroresValidacion = new List<ValidationResult>();
        var contextoValidacion = new ValidationContext(notificacion);
        var esValido = Validator.TryValidateObject(
            notificacion,
            contextoValidacion,
            erroresValidacion,
            validateAllProperties: true);

        if (!esValido)
        {
            _logger.LogWarning(
                "Datos de notificación incompletos o inválidos. TrackingId: {TrackingId} | Caso: {IdCaso}",
                trackingId,
                idCasoLimpio);

            return BadRequest(new
            {
                trackingId,
                mensaje = "Los datos de la notificación están incompletos o no son válidos."
            });
        }

        // 3. Hacer el envío en segundo plano para no bloquear Bizagi (202 Accepted)
        _logger.LogInformation(
            "Notificación encolada para envío. TrackingId: {TrackingId} | Caso: {IdCaso} | Etapa: {Etapa} | Aprobado: {Aprobado}",
            trackingId,
            idCasoLimpio,
            etapaLimpia,
            request.Aprobado);

        _ = Task.Run(async () =>
        {
            try
            {
                await _notificacionService.EnviarCorreoAsync(notificacion, trackingId);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Error al enviar notificación en segundo plano. TrackingId: {TrackingId} | Caso: {IdCaso}",
                    trackingId,
                    idCasoLimpio);
            }
        });

        return Accepted(new
        {
            trackingId,
            idCaso = idCasoLimpio,
            estado = "Encolado"
        });
    }
}