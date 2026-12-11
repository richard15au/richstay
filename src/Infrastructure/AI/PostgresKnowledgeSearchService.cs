using Microsoft.EntityFrameworkCore;
using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Entities;

namespace RichStay.Infrastructure.AI;

public class PostgresKnowledgeSearchService : IKnowledgeSearchService
{
    private const string CheckInPolicyType = "Check-in Policy";
    private const string HouseRulesPolicyType = "House Rules";
    private const string CancellationPolicyType = "Cancellation Policy";
    private const int ExcerptMaxLength = 240;

    private static readonly char[] WordSeparators =
        [' ', '\t', '\r', '\n', ',', '.', ';', ':', '!', '?', '"', '\'', '(', ')', '-', '/', '&', '+', '’'];

    private static readonly HashSet<string> StopWords = new(StringComparer.Ordinal)
    {
        "the", "and", "but", "for", "you", "your", "yours", "are", "was", "were", "our", "their", "they",
        "what", "when", "where", "which", "who", "why", "how", "does", "did", "can", "could", "should",
        "would", "will", "shall", "may", "might", "must", "have", "has", "had", "with", "this", "that",
        "these", "those", "from", "about", "into", "than", "then", "there", "here", "please", "tell",
        "give", "need", "want", "any", "all", "not", "get", "got", "its", "out", "yes", "per", "also",
        "more", "some", "such", "just", "very", "much", "many", "own", "anyone"
    };

    private static readonly Dictionary<string, string> PolicyKeywords = new(StringComparer.Ordinal)
    {
        ["check"] = CheckInPolicyType,
        ["checkin"] = CheckInPolicyType,
        ["arrival"] = CheckInPolicyType,
        ["arrive"] = CheckInPolicyType,
        ["cancel"] = CancellationPolicyType,
        ["cancellation"] = CancellationPolicyType,
        ["refund"] = CancellationPolicyType,
        ["refundable"] = CancellationPolicyType,
        ["pets"] = HouseRulesPolicyType,
        ["pet"] = HouseRulesPolicyType,
        ["smoking"] = HouseRulesPolicyType,
        ["smoke"] = HouseRulesPolicyType,
        ["quiet"] = HouseRulesPolicyType,
        ["noise"] = HouseRulesPolicyType,
        ["parking"] = HouseRulesPolicyType,
        ["wifi"] = HouseRulesPolicyType,
        ["rules"] = HouseRulesPolicyType,
        ["parties"] = HouseRulesPolicyType,
        ["party"] = HouseRulesPolicyType
    };

    private readonly IApplicationDbContext _context;

    public PostgresKnowledgeSearchService(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<PolicyCitation>> SearchPoliciesAsync(string query, int maxResults = 4, CancellationToken cancellationToken = default)
    {
        var tokens = Tokenize(query ?? string.Empty);

        if (tokens.Count == 0 || maxResults <= 0)
        {
            return [];
        }

        var properties = await _context.Properties
            .AsNoTracking()
            .Where(property => property.IsActive)
            .ToListAsync(cancellationToken);

        var matches = new List<(int Score, PolicyCitation Citation)>();

        foreach (var property in properties)
        {
            foreach (var chunk in GetPolicyChunks(property))
            {
                var score = Score(tokens, property, chunk.PolicyType, chunk.Text);

                if (score > 0)
                {
                    matches.Add((score, new PolicyCitation(property.Id, property.Name, chunk.PolicyType, Excerpt(chunk.Text))));
                }
            }
        }

        return matches
            .OrderByDescending(match => match.Score)
            .Take(maxResults)
            .Select(match => match.Citation)
            .ToList();
    }

    private static IEnumerable<(string PolicyType, string Text)> GetPolicyChunks(Property property)
    {
        (string PolicyType, string Text)[] chunks =
        [
            (CheckInPolicyType, property.CheckInPolicy),
            (HouseRulesPolicyType, property.HouseRules),
            (CancellationPolicyType, property.CancellationPolicy)
        ];

        return chunks.Where(chunk => !string.IsNullOrWhiteSpace(chunk.Text));
    }

    private static int Score(IReadOnlyCollection<string> tokens, Property property, string policyType, string text)
    {
        var nameTokens = Tokenize(property.Name);
        var locationTokens = Tokenize(property.Location);
        var policyTokens = Tokenize(policyType);
        var policyText = text.ToLowerInvariant();

        var score = 0;

        foreach (var token in tokens)
        {
            if (nameTokens.Contains(token))
            {
                score += 4;
            }

            if (locationTokens.Contains(token))
            {
                score += 3;
            }

            if (policyTokens.Contains(token))
            {
                score += 2;
            }

            if (policyText.Contains(token, StringComparison.Ordinal))
            {
                score += 1;
            }

            if (PolicyKeywords.TryGetValue(token, out var intendedPolicyType) && intendedPolicyType == policyType)
            {
                score += 3;
            }
        }

        return score;
    }

    private static string Excerpt(string text)
    {
        var trimmed = text.Trim();

        return trimmed.Length <= ExcerptMaxLength
            ? trimmed
            : string.Concat(trimmed[..ExcerptMaxLength].TrimEnd(), "…");
    }

    private static List<string> Tokenize(string value) => value
        .ToLowerInvariant()
        .Split(WordSeparators, StringSplitOptions.RemoveEmptyEntries)
        .Where(token => token.Length >= 3 && !StopWords.Contains(token))
        .Distinct()
        .ToList();
}
