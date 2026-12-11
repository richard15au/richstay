using RichStay.Application.Common.Interfaces;
using RichStay.Infrastructure.Identity;
using Microsoft.AspNetCore.Http.HttpResults;

namespace RichStay.Web.Endpoints;

public record AuthMeDto(bool IsAuthenticated, string? UserId, string? Name, string? Email, List<string> Roles, string AuthMode);

public class Auth : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(AuthMe, "me");
    }

    public Ok<AuthMeDto> AuthMe(IUser user, IConfiguration configuration)
    {
        return TypedResults.Ok(new AuthMeDto(
            IsAuthenticated: !string.IsNullOrEmpty(user.Id),
            UserId: user.Id,
            Name: user.Name,
            Email: user.Email,
            Roles: user.Roles ?? [],
            AuthMode: EntraAuthenticationExtensions.IsEntraConfigured(configuration) ? "EntraId" : "DevDemo"));
    }
}
