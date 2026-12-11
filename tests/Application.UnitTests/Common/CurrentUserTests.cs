using System.Security.Claims;
using RichStay.Application.Common.Interfaces;
using RichStay.Web.Services;
using Microsoft.AspNetCore.Http;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.Common;

public class CurrentUserTests
{
    private const string ObjectIdentifierClaim = "http://schemas.microsoft.com/identity/claims/objectidentifier";

    [Test]
    public void ShouldReadEntraIdClaims()
    {
        var user = CreateUser(
            new Claim("oid", "guest-1"),
            new Claim("name", "Demo Guest"),
            new Claim("preferred_username", "guest@richstay.local"),
            new Claim("roles", "Guest"));

        user.Id.ShouldBe("guest-1");
        user.Name.ShouldBe("Demo Guest");
        user.Email.ShouldBe("guest@richstay.local");
        user.Roles.ShouldBe(new[] { "Guest" });
    }

    [Test]
    public void ShouldReadObjectIdentifierClaimWhenOidIsMissing()
    {
        var user = CreateUser(new Claim(ObjectIdentifierClaim, "host-1"));

        user.Id.ShouldBe("host-1");
    }

    [Test]
    public void ShouldFallBackToNameIdentifierAndSubClaims()
    {
        CreateUser(new Claim(ClaimTypes.NameIdentifier, "name-identifier")).Id.ShouldBe("name-identifier");
        CreateUser(new Claim("sub", "subject")).Id.ShouldBe("subject");
    }

    [Test]
    public void ShouldFallBackToLegacyNameAndEmailClaims()
    {
        var user = CreateUser(
            new Claim(ClaimTypes.Name, "Legacy Name"),
            new Claim(ClaimTypes.Email, "legacy@richstay.local"));

        user.Name.ShouldBe("Legacy Name");
        user.Email.ShouldBe("legacy@richstay.local");
    }

    [Test]
    public void ShouldFallBackToEmailClaim()
    {
        CreateUser(new Claim("email", "fallback@richstay.local")).Email.ShouldBe("fallback@richstay.local");
    }

    [Test]
    public void ShouldCombineRoleClaimsWithoutDuplicates()
    {
        var user = CreateUser(
            new Claim(ClaimTypes.Role, "Host"),
            new Claim("roles", "host"),
            new Claim(ClaimTypes.Role, "Admin"));

        user.Roles.ShouldBe(new[] { "Host", "Admin" });
    }

    [Test]
    public void ShouldReportHostOrAdmin()
    {
        CreateUser(new Claim("roles", "Host")).IsHostOrAdmin.ShouldBeTrue();
        CreateUser(new Claim(ClaimTypes.Role, "Admin")).IsHostOrAdmin.ShouldBeTrue();
        CreateUser(new Claim("roles", "Administrator")).IsHostOrAdmin.ShouldBeTrue();
        CreateUser(new Claim("roles", "Guest")).IsHostOrAdmin.ShouldBeFalse();
    }

    [Test]
    public void ShouldReturnNullsWhenThereIsNoHttpContext()
    {
        var user = new CurrentUser(new HttpContextAccessor());

        user.Id.ShouldBeNull();
        user.Name.ShouldBeNull();
        user.Email.ShouldBeNull();
        user.Roles.ShouldBeNull();
    }

    private static IUser CreateUser(params Claim[] claims)
    {
        var httpContext = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test"))
        };

        return new CurrentUser(new HttpContextAccessor { HttpContext = httpContext });
    }
}
