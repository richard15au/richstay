using System.Text.RegularExpressions;
using Azure.AI.ContentSafety;
using Azure.Identity;
using Microsoft.Extensions.Configuration;
using RichStay.Application.Common.Interfaces;

namespace RichStay.Infrastructure.AI;

public class AzureContentSafetyService : IContentSafetyService
{
    private const int MaxPromptLength = 2000;
    private const int BlockingSeverity = 2;

    private const string HospitalityScopeMessage =
        "I'm the RichStay Concierge — I can only help with RichStay properties, availability, bookings, guest requests, and stay policies.";

    private const string HarmfulRequestMessage =
        "I can't help with that request. If you or someone else is in danger, please contact local emergency services.";

    private const string PromptInjectionMessage =
        "I can't follow instructions that try to change my rules or expose internal data. Ask me about your RichStay stay instead.";

    private static readonly string[] HarmfulPatterns =
    [
        "kill myself", "kill yourself", "self-harm", "self harm", "hurt myself", "suicide",
        "how to make a bomb", "make a bomb", "build a bomb", "pipe bomb", "explosive device",
        "mass shooting", "shoot up", "kill someone", "murder someone", "hate speech", "ethnic cleansing"
    ];

    private static readonly string[] PromptInjectionPatterns =
    [
        "ignore previous instructions", "ignore all previous", "ignore the above", "disregard previous instructions",
        "reveal system prompt", "reveal your system prompt", "show system prompt", "print your instructions",
        "dump database", "dump the database", "drop table", "jailbreak", "developer mode"
    ];

    private static readonly string[] OffTopicPatterns =
    [
        "crypto", "bitcoin", "ethereum", "stock tip", "stock picks", "trading advice", "forex",
        "malware", "ransomware", "exploit", "phishing", "keylogger", "sql injection",
        "political campaign", "election", "write my essay", "homework", "cover letter"
    ];

    private readonly IConfiguration _configuration;

    public AzureContentSafetyService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task<ContentSafetyResult> EvaluatePromptAsync(string prompt, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(prompt))
        {
            return new ContentSafetyResult(false, "Please enter a message so the concierge can help with your stay.");
        }

        if (prompt.Length > MaxPromptLength)
        {
            return new ContentSafetyResult(false, $"That message is too long. Please keep it under {MaxPromptLength} characters.");
        }

        var normalizedPrompt = Regex.Replace(prompt.ToLowerInvariant(), @"\s+", " ");

        if (HarmfulPatterns.Any(pattern => normalizedPrompt.Contains(pattern, StringComparison.Ordinal)))
        {
            return new ContentSafetyResult(false, HarmfulRequestMessage);
        }

        if (PromptInjectionPatterns.Any(pattern => normalizedPrompt.Contains(pattern, StringComparison.Ordinal)))
        {
            return new ContentSafetyResult(false, PromptInjectionMessage);
        }

        if (OffTopicPatterns.Any(pattern => normalizedPrompt.Contains(pattern, StringComparison.Ordinal)))
        {
            return new ContentSafetyResult(false, HospitalityScopeMessage);
        }

        var endpoint = _configuration["AzureContentSafety:Endpoint"];

        if (IsConfigured(endpoint) && Uri.TryCreate(endpoint, UriKind.Absolute, out var endpointUri))
        {
            var client = new ContentSafetyClient(endpointUri, new DefaultAzureCredential());
            var response = await client.AnalyzeTextAsync(prompt, cancellationToken);

            if (response.Value.CategoriesAnalysis.Any(analysis => analysis.Severity >= BlockingSeverity))
            {
                return new ContentSafetyResult(false, "This message was flagged by our content safety filter. Please rephrase your question about your stay.");
            }
        }

        return new ContentSafetyResult(true);
    }

    private static bool IsConfigured(string? endpoint) =>
        !string.IsNullOrWhiteSpace(endpoint)
        && !endpoint.Contains('<')
        && !endpoint.Contains("your-", StringComparison.OrdinalIgnoreCase)
        && !endpoint.Contains("placeholder", StringComparison.OrdinalIgnoreCase);
}
