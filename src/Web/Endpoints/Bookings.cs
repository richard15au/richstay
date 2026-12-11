using RichStay.Application.Bookings.Commands.CancelBooking;
using RichStay.Application.Bookings.Commands.CreateBooking;
using RichStay.Application.Bookings.Queries;
using RichStay.Application.Bookings.Queries.GetAllBookings;
using RichStay.Application.Bookings.Queries.GetBookingByRef;
using RichStay.Application.Bookings.Queries.GetMyBookings;
using RichStay.Domain.Constants;
using Microsoft.AspNetCore.Http.HttpResults;

namespace RichStay.Web.Endpoints;

public class Bookings : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetAllBookings).RequireAuthorization(Policies.RequireHostOrAdmin);
        groupBuilder.MapGet(GetMyBookings, "mine").RequireAuthorization(Policies.RequireGuestOrHigher);
        groupBuilder.MapGet(GetBookingByRef, "ref/{bookingRef}").RequireAuthorization(Policies.RequireGuestOrHigher);
        groupBuilder.MapPost(CreateBooking).RequireAuthorization(Policies.RequireGuestOrHigher);
        groupBuilder.MapPost(CancelBooking, "{id}/cancel").RequireAuthorization(Policies.RequireGuestOrHigher);
    }

    public async Task<Ok<List<BookingDto>>> GetAllBookings(ISender sender)
    {
        var result = await sender.Send(new GetAllBookingsQuery());

        return TypedResults.Ok(result);
    }

    public async Task<Ok<List<BookingDto>>> GetMyBookings(ISender sender)
    {
        var result = await sender.Send(new GetMyBookingsQuery());

        return TypedResults.Ok(result);
    }

    public async Task<Ok<BookingDto>> GetBookingByRef(ISender sender, string bookingRef)
    {
        var result = await sender.Send(new GetBookingByRefQuery(bookingRef));

        return TypedResults.Ok(result);
    }

    public async Task<Created<BookingDto>> CreateBooking(ISender sender, CreateBookingCommand command)
    {
        var booking = await sender.Send(command);

        return TypedResults.Created($"/{nameof(Bookings)}/ref/{booking.BookingReference}", booking);
    }

    public async Task<NoContent> CancelBooking(ISender sender, int id)
    {
        await sender.Send(new CancelBookingCommand(id));

        return TypedResults.NoContent();
    }
}
