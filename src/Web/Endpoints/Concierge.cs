using System.Text.Json;
using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Constants;
using Microsoft.AspNetCore.Http.HttpResults;

namespace RichStay.Web.Endpoints;

public record ConciergeChatRequest(int? SessionId, string Message);

public class Concierge : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(Chat, "chat").RequireAuthorization(Policies.RequireGuestOrHigher);
        groupBuilder.MapGet(GetMySessions, "sessions").RequireAuthorization(Policies.RequireGuestOrHigher);
    }

    public async Task Chat(HttpContext httpContext, IConciergeService concierge, ConciergeChatRequest request)
    {
        httpContext.Response.ContentType = "text/event-stream";
        httpContext.Response.Headers.CacheControl = "no-cache";

        await foreach (var streamEvent in concierge.StreamChatAsync(request.SessionId, request.Message, httpContext.RequestAborted))
        {
            await httpContext.Response.WriteAsync($"data: {JsonSerializer.Serialize(streamEvent, JsonSerializerOptions.Web)}\n\n", httpContext.RequestAborted);
            await httpContext.Response.Body.FlushAsync(httpContext.RequestAborted);
        }
    }

    public async Task<Ok<List<ChatSessionDto>>> GetMySessions(IConciergeService concierge)
    {
        var sessions = await concierge.GetMySessionsAsync();

        return TypedResults.Ok(sessions);
    }
}
