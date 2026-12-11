using RichStay.Domain.Entities;
using RichStay.Domain.Enums;

namespace RichStay.Application.GuestRequests.Queries;

public class GuestRequestDto
{
    public int Id { get; init; }

    public int BookingId { get; init; }

    public string BookingReference { get; init; } = string.Empty;

    public string PropertyName { get; init; } = string.Empty;

    public string GuestName { get; init; } = string.Empty;

    public GuestRequestType RequestType { get; init; }

    public string Notes { get; init; } = string.Empty;

    public GuestRequestStatus Status { get; init; }

    public string? StaffResponse { get; init; }

    public DateTimeOffset Created { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<GuestRequest, GuestRequestDto>()
                .ForMember(d => d.BookingReference, opt => opt.MapFrom(s => s.Booking.BookingReference))
                .ForMember(d => d.PropertyName, opt => opt.MapFrom(s => s.Booking.Property.Name))
                .ForMember(d => d.GuestName, opt => opt.MapFrom(s => s.Booking.GuestName));
        }
    }
}
