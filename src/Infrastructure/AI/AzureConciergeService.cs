using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using RichStay.Application.Common.Exceptions;
using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Enums;
using AiChatRole = Microsoft.Extensions.AI.ChatRole;
using ChatMessageEntity = RichStay.Domain.Entities.ChatMessage;
using ChatSessionEntity = RichStay.Domain.Entities.ChatSession;
using DomainChatRole = RichStay.Domain.Enums.ChatRole;

namespace RichStay.Infrastructure.AI;

public partial class AzureConciergeService : IConciergeService
{
    private const int TitleMaxLength = 80;
    private const int RecentMessageCount = 10;
    private const int DeltaChunkLength = 60;
    private const int MaxPolicies = 4;

    private const string SystemPrompt =
        """
        You are the RichStay Concierge, a warm and precise hospitality assistant.
        Help guests with RichStay properties, availability, their own bookings, guest requests and stay policies.
        Always cite the property policies you rely on by name and policy type.
        Use the available tools for real-time stays, bookings and guest requests instead of guessing.
        Never share other guests' data, never mention internal systems, and keep answers under 150 words.
        """;

    private readonly IApplicationDbContext _context;
    private readonly IUser _user;
    private readonly IContentSafetyService _contentSafety;
    private readonly IKnowledgeSearchService _knowledgeSearch;
    private readonly ConciergeTools _tools;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AzureConciergeService> _logger;
    private readonly IChatClient? _chatClient;

    public AzureConciergeService(
        IApplicationDbContext context,
        IUser user,
        IContentSafetyService contentSafety,
        IKnowledgeSearchService knowledgeSearch,
        ConciergeTools tools,
        IConfiguration configuration,
        ILogger<AzureConciergeService> logger,
        IServiceProvider serviceProvider)
    {
        _context = context;
        _user = user;
        _contentSafety = contentSafety;
        _knowledgeSearch = knowledgeSearch;
        _tools = tools;
        _configuration = configuration;
        _logger = logger;
        _chatClient = serviceProvider.GetService<IChatClient>();
    }

    public async IAsyncEnumerable<ConciergeStreamEvent> StreamChatAsync(
        int? sessionId,
        string message,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var userId = _user.Id;

        var safety = await _contentSafety.EvaluatePromptAsync(message, cancellationToken);

        if (!safety.IsAllowed)
        {
            yield return new ConciergeStreamEvent("blocked", Error: safety.BlockReason);
            yield break;
        }

        var session = await FindOrCreateSessionAsync(sessionId, userId, message, cancellationToken);

        if (session is null)
        {
            throw new ForbiddenAccessException();
        }

        var history = session.Messages
            .OrderBy(chatMessage => chatMessage.Created)
            .TakeLast(RecentMessageCount)
            .ToList();

        _context.ChatMessages.Add(new ChatMessageEntity
        {
            ChatSession = session,
            Role = DomainChatRole.User,
            Content = message
        });

        await _context.SaveChangesAsync(cancellationToken);

        yield return new ConciergeStreamEvent("session", SessionId: session.Id);

        var citations = await _knowledgeSearch.SearchPoliciesAsync(message, MaxPolicies, cancellationToken);

        var fullResponse = new StringBuilder();

        if (_chatClient is not null)
        {
            var chatOptions = new ChatOptions { Tools = _tools.CreateAiTools() };
            var chatMessages = BuildChatMessages(history, message, citations);

            await foreach (var update in _chatClient.GetStreamingResponseAsync(chatMessages, chatOptions, cancellationToken))
            {
                if (string.IsNullOrEmpty(update.Text))
                {
                    continue;
                }

                fullResponse.Append(update.Text);
                yield return new ConciergeStreamEvent("delta", Delta: update.Text);
            }
        }
        else
        {
            _logger.LogInformation(
                "Azure OpenAI is not configured (AzureOpenAI:Endpoint is '{Endpoint}'); answering with the local concierge.",
                _configuration["AzureOpenAI:Endpoint"]);

            var response = await BuildLocalResponseAsync(message, citations, cancellationToken);

            foreach (var chunk in Chunk(response))
            {
                fullResponse.Append(chunk);
                yield return new ConciergeStreamEvent("delta", Delta: chunk);
            }
        }

        _context.ChatMessages.Add(new ChatMessageEntity
        {
            ChatSession = session,
            Role = DomainChatRole.Assistant,
            Content = fullResponse.ToString(),
            CitationsJson = citations.Count > 0 ? JsonSerializer.Serialize(citations, JsonSerializerOptions.Web) : null
        });

        await _context.SaveChangesAsync(cancellationToken);

        if (citations.Count > 0)
        {
            yield return new ConciergeStreamEvent("citations", Citations: citations);
        }

        yield return new ConciergeStreamEvent("done", SessionId: session.Id);
    }

    public async Task<List<ChatSessionDto>> GetMySessionsAsync(CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var userId = _user.Id;

        var sessions = await _context.ChatSessions
            .AsNoTracking()
            .Include(session => session.Messages)
            .Where(session => session.UserId == userId)
            .OrderByDescending(session => session.LastModified)
            .ToListAsync(cancellationToken);

        return sessions
            .Select(session => new ChatSessionDto(
                session.Id,
                session.Title,
                session.Created,
                session.LastModified,
                session.Messages
                    .OrderBy(chatMessage => chatMessage.Created)
                    .Select(chatMessage => new ChatMessageDto(
                        chatMessage.Id,
                        chatMessage.Role.ToString(),
                        chatMessage.Content,
                        DeserializeCitations(chatMessage.CitationsJson),
                        chatMessage.Created))
                    .ToList()))
            .ToList();
    }

    private async Task<ChatSessionEntity?> FindOrCreateSessionAsync(
        int? sessionId,
        string userId,
        string message,
        CancellationToken cancellationToken)
    {
        if (!sessionId.HasValue)
        {
            var newSession = new ChatSessionEntity { UserId = userId, Title = Truncate(message) };

            _context.ChatSessions.Add(newSession);

            return newSession;
        }

        var session = await _context.ChatSessions
            .Include(existing => existing.Messages)
            .FirstOrDefaultAsync(existing => existing.Id == sessionId.Value, cancellationToken);

        if (session is null)
        {
            return null;
        }

        return string.Equals(session.UserId, userId, StringComparison.Ordinal) ? session : null;
    }

    private List<ChatMessage> BuildChatMessages(
        IReadOnlyCollection<ChatMessageEntity> history,
        string message,
        IReadOnlyList<PolicyCitation> citations)
    {
        var chatMessages = new List<ChatMessage> { new(AiChatRole.System, SystemPrompt) };

        if (citations.Count > 0)
        {
            var policyContext = string.Join(
                "\n",
                citations.Select(citation => $"- {citation.PropertyName} ({citation.PolicyType}): {citation.Excerpt}"));

            chatMessages.Add(new ChatMessage(AiChatRole.System, $"Relevant RichStay policy excerpts:\n{policyContext}"));
        }

        chatMessages.AddRange(history.Select(chatMessage => new ChatMessage(
            chatMessage.Role == DomainChatRole.Assistant ? AiChatRole.Assistant : AiChatRole.User,
            chatMessage.Content)));

        chatMessages.Add(new ChatMessage(AiChatRole.User, message));

        return chatMessages;
    }

    private async Task<string> BuildLocalResponseAsync(
        string message,
        IReadOnlyList<PolicyCitation> citations,
        CancellationToken cancellationToken)
    {
        var normalizedMessage = message.ToLowerInvariant();
        var bookingReference = BookingReferencePattern().Match(message) is { Success: true } match
            ? match.Value
            : null;

        if (bookingReference is not null)
        {
            var requestType = DetectRequestType(normalizedMessage);

            if (requestType is not null)
            {
                var request = await _tools.CreateGuestRequestAsync(bookingReference, requestType, message, cancellationToken);

                return $"Your {request.RequestType} request (#{request.RequestId}) is open for booking {request.BookingReference}. Our team will follow up shortly.";
            }

            if (ContainsAny(normalizedMessage, "booking", "reservation", "detail", "status"))
            {
                var booking = await _tools.GetBookingDetailsAsync(bookingReference, cancellationToken);

                return $"Booking {booking.BookingReference}: {booking.PropertyName} in {booking.PropertyLocation}, "
                    + $"{booking.CheckInDate:yyyy-MM-dd} to {booking.CheckOutDate:yyyy-MM-dd} for {booking.GuestsCount} guests. "
                    + $"Status: {booking.Status}.";
            }
        }

        if (ContainsAny(normalizedMessage, "my booking", "my reservation", "my stay", "my trip"))
        {
            var bookings = await _tools.GetMyBookingsAsync(cancellationToken);

            return bookings.Count == 0
                ? "You have no bookings with us yet. Tell me the city, dates and budget and I'll help you find a stay."
                : "Your RichStay bookings:\n" + string.Join(
                    "\n",
                    bookings.Select(booking =>
                        $"- {booking.BookingReference}: {booking.PropertyName}, {booking.CheckInDate:yyyy-MM-dd} to {booking.CheckOutDate:yyyy-MM-dd} ({booking.Status})"));
        }

        if (citations.Count > 0)
        {
            return "Here is what our policies say:\n"
                + string.Join("\n", citations.Select(citation => $"- {citation.PropertyName} — {citation.PolicyType}: {citation.Excerpt}"))
                + "\n\nAnything else I can check for your stay?";
        }

        if (ContainsAny(normalizedMessage, "stay", "available", "availability", "accommodation", "room", "book"))
        {
            var stays = await _tools.SearchAvailableStaysAsync(cancellationToken: cancellationToken);

            return stays.Count == 0
                ? "I couldn't find a matching RichStay property. Tell me the city, dates, guest count or nightly budget and I'll look again."
                : "Available RichStay stays:\n" + string.Join(
                    "\n",
                    stays.Select(stay => $"- {stay.Name} in {stay.Location}: {stay.PricePerNight:0} per night, sleeps {stay.MaxGuests}"));
        }

        return "I'm the RichStay Concierge. I can help with stays and availability, your bookings, guest requests and property policies. What would you like to know?";
    }

    private static string? DetectRequestType(string normalizedMessage) => normalizedMessage switch
    {
        _ when ContainsAny(normalizedMessage, "late checkout", "late check-out") => nameof(GuestRequestType.LateCheckout),
        _ when ContainsAny(normalizedMessage, "housekeeping", "clean the") => nameof(GuestRequestType.Housekeeping),
        _ when ContainsAny(normalizedMessage, "airport") => nameof(GuestRequestType.AirportPickup),
        _ => null
    };

    private static bool ContainsAny(string value, params string[] terms)
        => terms.Any(term => value.Contains(term, StringComparison.Ordinal));

    private static IEnumerable<string> Chunk(string value)
    {
        for (var index = 0; index < value.Length; index += DeltaChunkLength)
        {
            yield return value.Substring(index, Math.Min(DeltaChunkLength, value.Length - index));
        }
    }

    private static List<PolicyCitation> DeserializeCitations(string? citationsJson)
        => string.IsNullOrWhiteSpace(citationsJson)
            ? []
            : JsonSerializer.Deserialize<List<PolicyCitation>>(citationsJson, JsonSerializerOptions.Web) ?? [];

    private static string Truncate(string message)
    {
        var title = message.Trim();

        return title.Length <= TitleMaxLength ? title : title[..TitleMaxLength];
    }

    [GeneratedRegex("RS-\\d{4}-\\d{4}", RegexOptions.IgnoreCase)]
    private static partial Regex BookingReferencePattern();
}
