using System.Text.Json;
using System.Text.Json.Serialization;

namespace Backend.Models;

// DTOs 
public class CatalogoOpcionDto
{
    [JsonPropertyName("codigo")]
    public int Codigo { get; set; }

    [JsonPropertyName("descripcion")]
    public string Descripcion { get; set; } = string.Empty;
}

public class CatalogosResponseDto
{
    [JsonPropertyName("tiposIdentificacion")]
    public List<CatalogoOpcionDto> TiposIdentificacion { get; set; } = new();

    [JsonPropertyName("estadosCiviles")]
    public List<CatalogoOpcionDto> EstadosCiviles { get; set; } = new();
}

// Modelo interno en IMemoryCache
public class ParametricaCacheItem
{
    public string IdBizagi { get; set; } = string.Empty;
    public int Codigo { get; set; }
    public string Descripcion { get; set; } = string.Empty;
}

// Modelos de deserialización OData
public class ODataEntitiesResponse
{
    [JsonPropertyName("value")]
    public List<ODataEntityMeta> Value { get; set; } = new();
}

public class ODataEntityMeta
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
}

public class ODataEntityValuesResponse
{
    [JsonPropertyName("value")]
    public List<ODataEntityRow> Value { get; set; } = new();
}

public class ODataEntityRow
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("parameters")]
    public List<ODataRowParameter> Parameters { get; set; } = new();
}

public class ODataRowParameter
{
    [JsonPropertyName("xpath")]
    public string Xpath { get; set; } = string.Empty;

    [JsonPropertyName("value")]
    public JsonElement Value { get; set; }
}