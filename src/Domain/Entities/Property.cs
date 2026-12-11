namespace RichStay.Domain.Entities;

public class Property : BaseAuditableEntity
{
    public string Name { get; set; } = string.Empty;

    public string Location { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public decimal PricePerNight { get; set; }

    public int MaxGuests { get; set; }

    public int Bedrooms { get; set; }

    public string ImageUrl { get; set; } = string.Empty;

    public string Amenities { get; set; } = string.Empty;

    public string CheckInPolicy { get; set; } = string.Empty;

    public string HouseRules { get; set; } = string.Empty;

    public string CancellationPolicy { get; set; } = string.Empty;

    public string HostUserId { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;

    public IList<Booking> Bookings { get; private set; } = new List<Booking>();
}
