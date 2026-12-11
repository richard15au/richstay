using RichStay.Domain.Entities;

namespace RichStay.Application.Properties.Queries;

public class PropertyDto
{
    public int Id { get; init; }

    public string Name { get; init; } = string.Empty;

    public string Location { get; init; } = string.Empty;

    public string Description { get; init; } = string.Empty;

    public decimal PricePerNight { get; init; }

    public int MaxGuests { get; init; }

    public int Bedrooms { get; init; }

    public string ImageUrl { get; init; } = string.Empty;

    public string Amenities { get; init; } = string.Empty;

    public string CheckInPolicy { get; init; } = string.Empty;

    public string HouseRules { get; init; } = string.Empty;

    public string CancellationPolicy { get; init; } = string.Empty;

    public string HostUserId { get; init; } = string.Empty;

    public bool IsActive { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<Property, PropertyDto>();
        }
    }
}
