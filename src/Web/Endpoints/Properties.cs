using RichStay.Application.Properties.Commands.CreateProperty;
using RichStay.Application.Properties.Queries;
using RichStay.Application.Properties.Queries.GetProperties;
using RichStay.Application.Properties.Queries.GetPropertyById;
using RichStay.Domain.Constants;
using Microsoft.AspNetCore.Http.HttpResults;

namespace RichStay.Web.Endpoints;

public class Properties : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetProperties);
        groupBuilder.MapGet(GetPropertyById, "{id}");
        groupBuilder.MapPost(CreateProperty).RequireAuthorization(Policies.RequireHostOrAdmin);
    }

    public async Task<Ok<List<PropertyDto>>> GetProperties(ISender sender, [AsParameters] GetPropertiesQuery query)
    {
        var result = await sender.Send(query);

        return TypedResults.Ok(result);
    }

    public async Task<Ok<PropertyDto>> GetPropertyById(ISender sender, int id)
    {
        var result = await sender.Send(new GetPropertyByIdQuery(id));

        return TypedResults.Ok(result);
    }

    public async Task<Created<int>> CreateProperty(ISender sender, CreatePropertyCommand command)
    {
        var id = await sender.Send(command);

        return TypedResults.Created($"/{nameof(Properties)}/{id}", id);
    }
}
