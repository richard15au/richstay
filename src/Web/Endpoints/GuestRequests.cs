using RichStay.Application.GuestRequests.Commands.CreateGuestRequest;
using RichStay.Application.GuestRequests.Commands.UpdateGuestRequestStatus;
using RichStay.Application.GuestRequests.Queries;
using RichStay.Application.GuestRequests.Queries.GetGuestRequests;
using RichStay.Domain.Constants;
using Microsoft.AspNetCore.Http.HttpResults;

namespace RichStay.Web.Endpoints;

public class GuestRequests : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetGuestRequests).RequireAuthorization(Policies.RequireHostOrAdmin);
        groupBuilder.MapPost(CreateGuestRequest).RequireAuthorization(Policies.RequireGuestOrHigher);
        groupBuilder.MapPut(UpdateGuestRequestStatus, "{id}").RequireAuthorization(Policies.RequireHostOrAdmin);
    }

    public async Task<Ok<List<GuestRequestDto>>> GetGuestRequests(ISender sender, [AsParameters] GetGuestRequestsQuery query)
    {
        var result = await sender.Send(query);

        return TypedResults.Ok(result);
    }

    public async Task<Created<int>> CreateGuestRequest(ISender sender, CreateGuestRequestCommand command)
    {
        var id = await sender.Send(command);

        return TypedResults.Created($"/{nameof(GuestRequests)}/{id}", id);
    }

    public async Task<Results<NoContent, BadRequest>> UpdateGuestRequestStatus(ISender sender, int id, UpdateGuestRequestStatusCommand command)
    {
        if (id != command.Id) return TypedResults.BadRequest();

        await sender.Send(command);

        return TypedResults.NoContent();
    }
}
