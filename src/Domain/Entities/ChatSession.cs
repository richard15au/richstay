namespace RichStay.Domain.Entities;

public class ChatSession : BaseAuditableEntity
{
    public string UserId { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public IList<ChatMessage> Messages { get; private set; } = new List<ChatMessage>();
}
