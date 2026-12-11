using RichStay.Domain.Entities;
using RichStay.Domain.Enums;

namespace RichStay.Application.Bookings.Queries;

public class BookingDto
{
    public int Id { get; init; }

    public string BookingReference { get; init; } = string.Empty;

    public int PropertyId { get; init; }

    public string PropertyName { get; init; } = string.Empty;

    public string PropertyLocation { get; init; } = string.Empty;

    public string PropertyImageUrl { get; init; } = string.Empty;

    public string GuestUserId { get; init; } = string.Empty;

    public string GuestName { get; init; } = string.Empty;

    public string GuestEmail { get; init; } = string.Empty;

    public DateOnly CheckInDate { get; init; }

    public DateOnly CheckOutDate { get; init; }

    public int GuestsCount { get; init; }

    public decimal TotalPrice { get; init; }

    public BookingStatus Status { get; init; }

    public int GuestRequestsCount { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<Booking, BookingDto>()
                .ForMember(d => d.PropertyName, opt => opt.MapFrom(s => s.Property.Name))
                .ForMember(d => d.PropertyLocation, opt => opt.MapFrom(s => s.Property.Location))
                .ForMember(d => d.PropertyImageUrl, opt => opt.MapFrom(s => s.Property.ImageUrl))
                .ForMember(d => d.GuestRequestsCount, opt => opt.MapFrom(s => s.GuestRequests.Count));
        }
    }
}
