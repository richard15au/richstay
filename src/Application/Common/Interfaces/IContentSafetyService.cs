namespace RichStay.Application.Common.Interfaces;

public record ContentSafetyResult(bool IsAllowed, string? BlockReason = null);

public interface IContentSafetyService
{
    Task<ContentSafetyResult> EvaluatePromptAsync(string prompt, CancellationToken cancellationToken = default);
}
