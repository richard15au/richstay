using System.Globalization;
using System.Text.Json;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.AI;
using RichStay.Application.Bookings.Queries;
using RichStay.Application.Bookings.Queries.GetBookingByRef;
using RichStay.Application.Bookings.Queries.GetMyBookings;
using RichStay.Application.Common.Interfaces;
using RichStay.Application.GuestRequests.Commands.CreateGuestRequest;
using RichStay.Domain.Enums;

namespace RichStay.Infrastructure.AI;

public record StaySummary(int Id, string Name, string Location, decimal PricePerNight, int MaxGuests, int Bedrooms);

public record GuestRequestSummary(int RequestId, string BookingReference, string RequestType, string Status);

public class ConciergeTools
{
    private const int MaxStays = 5;

    private readonly IApplicationDbContext _context;
    private readonly ISender _sender;
    private readonly IUser _user;

    public ConciergeTools(IApplicationDbContext context, ISender sender, IUser user)
    {
        _context = context;
        _sender = sender;
        _user = user;
    }

    public IList<AITool> CreateAiTools() =>
    [
        AIFunctionFactory.Create(SearchAvailableStaysAsync, "SearchAvailableStays",
            "Find active RichStay properties that are free for the given location, dates, guest count and nightly budget.", JsonSerializerOptions.Web),
        AIFunctionFactory.Create(GetMyBookingsAsync, "GetMyBookings",
            "List the current guest's RichStay bookings.", JsonSerializerOptions.Web),
        AIFunctionFactory.Create(GetBookingDetailsAsync, "GetBookingDetails",
            "Get the details of one RichStay booking by its reference, for example RS-2026-1001.", JsonSerializerOptions.Web),
        AIFunctionFactory.Create(CreateGuestRequestAsync, "CreateGuestRequest",
            "Create a guest request (LateCheckout, Housekeeping, AirportPickup or Other) for one of the current guest's bookings.", JsonSerializerOptions.Web)
    ];

    public async Task<List<StaySummary>> SearchAvailableStaysAsync(
        string? location = null,
        string? checkIn = null,
        string? checkOut = null,
        int? guests = null,
        decimal? maxPrice = null,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Properties
            .AsNoTracking()
            .Where(property => property.IsActive);

        if (DateOnly.TryParse(checkIn, CultureInfo.InvariantCulture, out var checkInDate)
            && DateOnly.TryParse(checkOut, CultureInfo.InvariantCulture, out var checkOutDate))
        {
            query = query.Where(property => !property.Bookings.Any(booking =>
                booking.Status != BookingStatus.Cancelled
                && booking.CheckInDate < checkOutDate
                && booking.CheckOutDate > checkInDate));
        }

        if (!string.IsNullOrWhiteSpace(location))
        {
            var term = location.ToLowerInvariant();

            query = query.Where(property =>
                property.Location.ToLower().Contains(term) || property.Name.ToLower().Contains(term));
        }

        if (guests.HasValue)
        {
            query = query.Where(property => property.MaxGuests >= guests);
        }

        if (maxPrice.HasValue)
        {
            query = query.Where(property => property.PricePerNight <= maxPrice);
        }

        return await query
            .OrderBy(property => property.PricePerNight)
            .Take(MaxStays)
            .Select(property => new StaySummary(
                property.Id,
                property.Name,
                property.Location,
                property.PricePerNight,
                property.MaxGuests,
                property.Bedrooms))
            .ToListAsync(cancellationToken);
    }

    public Task<List<BookingDto>> GetMyBookingsAsync(CancellationToken cancellationToken = default)
        => _sender.Send(new GetMyBookingsQuery(), cancellationToken);

    public Task<BookingDto> GetBookingDetailsAsync(string bookingRef, CancellationToken cancellationToken = default)
        => _sender.Send(new GetBookingByRefQuery(bookingRef), cancellationToken);

    public async Task<GuestRequestSummary> CreateGuestRequestAsync(
        string bookingRef,
        string requestType,
        string notes,
        CancellationToken cancellationToken = default)
    {
        var booking = await _sender.Send(new GetBookingByRefQuery(bookingRef), cancellationToken);

        var parsedType = Enum.TryParse<GuestRequestType>(requestType, ignoreCase: true, out var type)
            ? type
            : GuestRequestType.Other;

        var requestId = await _sender.Send(
            new CreateGuestRequestCommand(booking.Id, parsedType, notes),
            cancellationToken);

        return new GuestRequestSummary(requestId, booking.BookingReference, parsedType.ToString(), GuestRequestStatus.Open.ToString());
    }
}
