using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.UnitTests.Common;

internal class TestUser : IUser
{
    public TestUser(string? id = null, params string[] roles)
    {
        Id = id;
        Roles = roles.ToList();
    }

    public string? Id { get; }

    public string? Name => null;

    public string? Email => null;

    public List<string>? Roles { get; }
}
