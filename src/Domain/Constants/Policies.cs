namespace RichStay.Domain.Constants;

public abstract class Policies
{
    public const string CanPurge = nameof(CanPurge);

    public const string RequireGuestOrHigher = nameof(RequireGuestOrHigher);

    public const string RequireHostOrAdmin = nameof(RequireHostOrAdmin);

    public const string RequireAdmin = nameof(RequireAdmin);
}