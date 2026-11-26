using System.Text.Json.Serialization;

namespace Backend.Models;

public class ArchivoODataDto
{
    [JsonPropertyName("fileName")]
    public string FileName { get; set; } = string.Empty;

    [JsonPropertyName("data")]
    public string Data { get; set; } = string.Empty;
}

public class StartParameterDto
{
    [JsonPropertyName("xpath")]
    public string Xpath { get; set; } = string.Empty;

    [JsonPropertyName("value")]
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public object? Value { get; set; }

    [JsonPropertyName("files")]
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<ArchivoODataDto>? Files { get; set; }
}

public class EnviarDatosRequest
{
    [JsonPropertyName("startParameters")]
    public List<StartParameterDto> StartParameters { get; set; } = new();
}