namespace RichStay.Application.Common.Interfaces;

public interface IUser
{
    string? Id { get; }

    string? Name { get; }

    string? Email { get; }

    List<string>? Roles { get; }

    bool IsInRole(string role) => Roles?.Any(r => string.Equals(r, role, StringComparison.OrdinalIgnoreCase)) == true;

    bool IsHostOrAdmin => IsInRole(RichStay.Domain.Constants.Roles.Host)
        || IsInRole(RichStay.Domain.Constants.Roles.Admin)
        || IsInRole(RichStay.Domain.Constants.Roles.Administrator);
}
