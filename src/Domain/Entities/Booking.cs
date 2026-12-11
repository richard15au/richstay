namespace RichStay.Domain.Entities;

public class Booking : BaseAuditableEntity
{
    public string BookingReference { get; set; } = string.Empty;

    public int PropertyId { get; set; }

    public Property Property { get; set; } = null!;

    public string GuestUserId { get; set; } = string.Empty;

    public string GuestName { get; set; } = string.Empty;

    public string GuestEmail { get; set; } = string.Empty;

    public DateOnly CheckInDate { get; set; }

    public DateOnly CheckOutDate { get; set; }

    public int GuestsCount { get; set; }

    public decimal TotalPrice { get; set; }

    public BookingStatus Status { get; set; } = BookingStatus.Confirmed;

    public IList<GuestRequest> GuestRequests { get; private set; } = new List<GuestRequest>();
}
