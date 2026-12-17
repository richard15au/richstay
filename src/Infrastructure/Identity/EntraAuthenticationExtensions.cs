using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Identity.Web;

using RichStay.Domain.Constants;

namespace RichStay.Infrastructure.Identity;

public static class EntraAuthenticationExtensions
{
    public static bool IsEntraConfigured(IConfiguration configuration)
        => IsConfigured(configuration["AzureAd:TenantId"], "YOUR_TENANT_ID")
            && IsConfigured(configuration["AzureAd:ClientId"], "YOUR_CLIENT_ID");

    public static void AddRichStayAuthenticationAndAuthorization(this IHostApplicationBuilder builder)
    {
        if (IsEntraConfigured(builder.Configuration))
        {
            builder.Services
                .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
                .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"));
        }
        else if (builder.Environment.IsDevelopment() || builder.Configuration.GetValue<bool>("Auth:AllowDemoAuth"))
        {
            builder.Services
                .AddAuthentication(DevDemoAuthenticationHandler.SchemeName)
                .AddScheme<AuthenticationSchemeOptions, DevDemoAuthenticationHandler>(
                    DevDemoAuthenticationHandler.SchemeName,
                    _ => { });
        }

        builder.Services.AddAuthorization(options =>
        {
            options.AddPolicy(Policies.CanPurge, policy =>
                policy.RequireRole(Roles.Administrator, Roles.Admin));

            options.AddPolicy(Policies.RequireGuestOrHigher, policy =>
                policy.RequireRole(Roles.Guest, Roles.Host, Roles.Admin, Roles.Administrator));

            options.AddPolicy(Policies.RequireHostOrAdmin, policy =>
                policy.RequireRole(Roles.Host, Roles.Admin, Roles.Administrator));

            options.AddPolicy(Policies.RequireAdmin, policy =>
                policy.RequireRole(Roles.Admin, Roles.Administrator));
        });
    }

    private static bool IsConfigured(string? value, string placeholder)
        => !string.IsNullOrWhiteSpace(value)
            && !string.Equals(value, placeholder, StringComparison.OrdinalIgnoreCase);
}
