using RichStay.Application.Common.Exceptions;
using RichStay.Application.GuestRequests.Commands.CreateGuestRequest;
using RichStay.Application.UnitTests.Common;
using RichStay.Domain.Constants;
using RichStay.Domain.Entities;
using RichStay.Domain.Enums;
using RichStay.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.GuestRequests.Commands;

public class CreateGuestRequestCommandHandlerTests
{
    private ApplicationDbContext _context = null!;

    [SetUp]
    public void Setup()
    {
        _context = TestDatabase.CreateContext();
    }

    [TearDown]
    public void TearDown()
    {
        _context.Dispose();
    }

    [Test]
    public async Task ShouldCreateRequestForOwnBooking()
    {
        var booking = await AddBookingAsync("guest-1");

        var handler = new CreateGuestRequestCommandHandler(_context, new TestUser("guest-1", Roles.Guest));

        var id = await handler.Handle(
            new CreateGuestRequestCommand(booking.Id, GuestRequestType.LateCheckout, "Checkout at 2:00 PM."),
            CancellationToken.None);

        id.ShouldBeGreaterThan(0);

        var guestRequest = await _context.GuestRequests.SingleAsync();
        guestRequest.BookingId.ShouldBe(booking.Id);
        guestRequest.Status.ShouldBe(GuestRequestStatus.Open);
    }

    [Test]
    public async Task ShouldThrowForbiddenForAnotherGuestsBooking()
    {
        var booking = await AddBookingAsync("guest-2");

        var handler = new CreateGuestRequestCommandHandler(_context, new TestUser("guest-1", Roles.Guest));

        await Should.ThrowAsync<ForbiddenAccessException>(
            () => handler.Handle(
                new CreateGuestRequestCommand(booking.Id, GuestRequestType.Housekeeping, "Extra towels."),
                CancellationToken.None));

        (await _context.GuestRequests.CountAsync()).ShouldBe(0);
    }

    [TestCase(Roles.Host)]
    [TestCase(Roles.Admin)]
    public async Task ShouldAllowHostOrAdminToCreateRequestForAnotherGuestsBooking(string role)
    {
        var booking = await AddBookingAsync("guest-1");

        var handler = new CreateGuestRequestCommandHandler(_context, new TestUser("host-1", role));

        var id = await handler.Handle(
            new CreateGuestRequestCommand(booking.Id, GuestRequestType.AirportPickup, "Arriving on QF612."),
            CancellationToken.None);

        id.ShouldBeGreaterThan(0);
        (await _context.GuestRequests.CountAsync()).ShouldBe(1);
    }

    private async Task<Booking> AddBookingAsync(string guestUserId)
    {
        var booking = TestDatabase.CreateBooking(guestUserId);

        _context.Bookings.Add(booking);

        await _context.SaveChangesAsync();

        return booking;
    }
}
