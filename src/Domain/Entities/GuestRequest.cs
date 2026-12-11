namespace RichStay.Domain.Entities;

public class GuestRequest : BaseAuditableEntity
{
    public int BookingId { get; set; }

    public Booking Booking { get; set; } = null!;

    public GuestRequestType RequestType { get; set; }

    public string Notes { get; set; } = string.Empty;

    public GuestRequestStatus Status { get; set; } = GuestRequestStatus.Open;

    public string? StaffResponse { get; set; }
}
