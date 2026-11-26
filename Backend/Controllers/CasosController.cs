using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api/casos")]
public class CasosController : ControllerBase
{
    private readonly BizagiService _bizagiService;
    private readonly ILogger<CasosController> _logger;

    public CasosController(BizagiService bizagiService, ILogger<CasosController> logger)
    {
        _bizagiService = bizagiService;
        _logger = logger;
    }

    [HttpPost]
    [Authorize(Roles = "ANALISTA")]
    public async Task<ActionResult<CrearCasoResponse>> CrearCaso()
    {
        try
        {
            var numeroCaso = await _bizagiService.CrearCasoAsync();
            _logger.LogInformation("Caso creado exitosamente en Bizagi: {NumeroCaso}", numeroCaso);
            return Ok(new CrearCasoResponse(true, numeroCaso));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al crear caso en Bizagi");
            return StatusCode(502, new { mensaje = "No se pudo crear el caso en Bizagi. Verifica si se generó antes de reintentar." });
        }
    }

    [HttpGet("{idCase:int}/workitems")]
    public async Task<IActionResult> ObtenerWorkitems(int idCase)
    {
        try
        {
            var workitems = await _bizagiService.ObtenerWorkitemsAsync(idCase);
            return Ok(workitems);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al obtener workitems del caso {IdCase}", idCase);
            return StatusCode(500, new { mensaje = ex.Message });
        }
    }

    [HttpPost("{idCase:int}/workitems/{workitemId:int}/next")]
    public async Task<IActionResult> AvanzarWorkitem(
        int idCase,
        int workitemId,
        [FromBody] AvanzarCasoRequestDto request)
    {
        try
        {
            var resultado = await _bizagiService.AvanzarWorkitemAsync(idCase, workitemId, request);
            return Ok(new { exito = true, respuesta = resultado });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al avanzar workitem {WorkitemId} del caso {IdCase}", workitemId, idCase);
            return StatusCode(500, new { exito = false, mensaje = ex.Message });
        }
    }

//información del caso
    [HttpGet("{idCase:int}")]
    public async Task<IActionResult> ObtenerCaso(int idCase)
    {
        try
        {
            var caso = await _bizagiService.ObtenerCasoAsync(idCase);
            return Ok(caso);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al obtener el caso {IdCase}", idCase);
            return StatusCode(500, new { exito = false, mensaje = ex.Message });
        }
    }

    [HttpGet("archivo")]
    public async Task<IActionResult> DescargarArchivo([FromQuery] string url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return BadRequest(new { exito = false, mensaje = "La URL del archivo es obligatoria." });
        }

        try
        {
            var (bytes, contentType) = await _bizagiService.DescargarArchivoAsync(url);
            return File(bytes, contentType);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al descargar archivo desde Bizagi");
            return StatusCode(500, new { exito = false, mensaje = ex.Message });
        }
    }

    [HttpPost("{idCase:int}/workitems/{workitemId:int}/aprobar")]
    public async Task<IActionResult> ResolverCasoAprobador(
        int idCase,
        int workitemId,
        [FromBody] AprobarCasoRequestDto request)
    {
        try
        {
            var resultado = await _bizagiService.ResolverCasoAprobadorAsync(idCase, workitemId, request);
            return Ok(new { exito = true, respuesta = resultado });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al resolver workitem {WorkitemId} del caso {IdCase}", workitemId, idCase);
            return StatusCode(500, new { exito = false, mensaje = ex.Message });
        }
    }
}