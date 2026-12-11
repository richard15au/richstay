using System.Security.Claims;
using System.Text.Encodings.Web;

using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using RichStay.Domain.Constants;

namespace RichStay.Infrastructure.Identity;

public class DevDemoAuthenticationHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string SchemeName = "DevDemo";

    private const string UserIdHeader = "X-Demo-User-Id";
    private const string UserNameHeader = "X-Demo-User-Name";
    private const string UserEmailHeader = "X-Demo-User-Email";
    private const string RolesHeader = "X-Demo-Roles";
    private const string RolesClaimType = "roles";

    private static readonly string[] AllowedRoles = [Roles.Guest, Roles.Host, Roles.Admin];

    public DevDemoAuthenticationHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder)
        : base(options, logger, encoder)
    {
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var userId = HeaderOrDefault(UserIdHeader, "demo-guest-1");
        var userName = HeaderOrDefault(UserNameHeader, "Demo Guest");
        var userEmail = HeaderOrDefault(UserEmailHeader, "guest@richstay.local");
        var roles = HeaderOrDefault(RolesHeader, Roles.Guest)
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(role => AllowedRoles.Contains(role, StringComparer.OrdinalIgnoreCase))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var claims = new List<Claim>
        {
            new("oid", userId),
            new(ClaimTypes.NameIdentifier, userId),
            new("name", userName),
            new("preferred_username", userEmail)
        };

        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));
        claims.AddRange(roles.Select(role => new Claim(RolesClaimType, role)));

        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, SchemeName));

        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName)));
    }

    private string HeaderOrDefault(string headerName, string fallback)
    {
        if (Request.Headers.TryGetValue(headerName, out var value) && !string.IsNullOrWhiteSpace(value))
        {
            return value.ToString().Trim();
        }

        return fallback;
    }
}
