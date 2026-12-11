namespace RichStay.Application.Common.Interfaces;

public interface IKnowledgeSearchService
{
    Task<IReadOnlyList<PolicyCitation>> SearchPoliciesAsync(string query, int maxResults = 4, CancellationToken cancellationToken = default);
}
