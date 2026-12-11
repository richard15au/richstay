namespace RichStay.Domain.Entities;

public class ChatMessage : BaseAuditableEntity
{
    public int ChatSessionId { get; set; }

    public ChatSession ChatSession { get; set; } = null!;

    public ChatRole Role { get; set; }

    public string Content { get; set; } = string.Empty;

    public string? CitationsJson { get; set; }
}
