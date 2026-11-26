using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api/catalogos")]
public class CatalogosController(BizagiCatalogosService catalogosService) : ControllerBase
{
    private readonly BizagiCatalogosService _catalogosService = catalogosService;

    [HttpGet]
    public async Task<IActionResult> ObtenerCatalogos()
    {
        var catalogos = await _catalogosService.ObtenerCatalogosParaFrontAsync();
        return Ok(catalogos);
    }

    [HttpPost("refrescar")]
    public async Task<IActionResult> RefrescarCache()
    {
        _catalogosService.InvalidarCache();
        var catalogos = await _catalogosService.ObtenerCatalogosParaFrontAsync();
        return Ok(catalogos);
    }
}