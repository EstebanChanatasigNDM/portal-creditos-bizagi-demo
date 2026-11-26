namespace Backend.Models;
public class WorkitemDto
{
    public int Id { get; set; }
    public string? TaskName { get; set; }
    public string? DisplayName { get; set; }
    public string? State { get; set; }
}