namespace Backend.Models;

public class BizagiOptions
{
    public string BaseUrl { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;
    public string ProcessId { get; set; } = string.Empty;
    public string XPathFechaCreacion { get; set; } = string.Empty;
    public int CacheCatalogosHoras { get; set; } = 12;
}