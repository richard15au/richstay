using System.Security.Claims;

using RichStay.Application.Common.Interfaces;

namespace RichStay.Web.Services;

public class CurrentUser : IUser
{
    private const string ObjectIdentifierClaim = "http://schemas.microsoft.com/identity/claims/objectidentifier";
    private const string RolesClaim = "roles";

    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUser(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public string? Id => FindFirstValue("oid", ObjectIdentifierClaim, ClaimTypes.NameIdentifier, "sub");
    public string? Name => FindFirstValue("name", ClaimTypes.Name);
    public string? Email => FindFirstValue("preferred_username", ClaimTypes.Email, "email");
    public List<string>? Roles => _httpContextAccessor.HttpContext?.User is { } user
        ? user.FindAll(ClaimTypes.Role).Concat(user.FindAll(RolesClaim))
            .Select(x => x.Value)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList()
        : null;

    private string? FindFirstValue(params string[] claimTypes)
        => claimTypes
            .Select(claimType => _httpContextAccessor.HttpContext?.User?.FindFirstValue(claimType))
            .FirstOrDefault(value => !string.IsNullOrWhiteSpace(value));

}
