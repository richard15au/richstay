namespace RichStay.Application.Common.Interfaces;

public record PolicyCitation(int PropertyId, string PropertyName, string PolicyType, string Excerpt);

public record ConciergeStreamEvent(
    string Type,
    string? Delta = null,
    int? SessionId = null,
    IReadOnlyList<PolicyCitation>? Citations = null,
    string? ToolName = null,
    string? Error = null);

public record ChatSessionDto(
    int Id,
    string Title,
    DateTimeOffset Created,
    DateTimeOffset LastModified,
    List<ChatMessageDto> Messages);

public record ChatMessageDto(
    int Id,
    string Role,
    string Content,
    List<PolicyCitation> Citations,
    DateTimeOffset Created);

public interface IConciergeService
{
    IAsyncEnumerable<ConciergeStreamEvent> StreamChatAsync(int? sessionId, string message, CancellationToken cancellationToken = default);

    Task<List<ChatSessionDto>> GetMySessionsAsync(CancellationToken cancellationToken = default);
}
