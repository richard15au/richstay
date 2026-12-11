using RichStay.Application.Bookings.Commands.CancelBooking;
using RichStay.Application.Common.Exceptions;
using RichStay.Application.UnitTests.Common;
using RichStay.Domain.Constants;
using RichStay.Domain.Entities;
using RichStay.Domain.Enums;
using RichStay.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.Bookings.Commands;

public class CancelBookingCommandHandlerTests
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
    public async Task ShouldCancelBookingOwnedByCurrentUser()
    {
        var booking = await AddBookingAsync("guest-1");

        var handler = new CancelBookingCommandHandler(_context, new TestUser("guest-1", Roles.Guest));

        await handler.Handle(new CancelBookingCommand(booking.Id), CancellationToken.None);

        _context.ChangeTracker.Clear();
        (await _context.Bookings.SingleAsync()).Status.ShouldBe(BookingStatus.Cancelled);
    }

    [Test]
    public async Task ShouldThrowForbiddenWhenCancellingAnotherGuestsBooking()
    {
        var booking = await AddBookingAsync("guest-2");

        var handler = new CancelBookingCommandHandler(_context, new TestUser("guest-1", Roles.Guest));

        await Should.ThrowAsync<ForbiddenAccessException>(
            () => handler.Handle(new CancelBookingCommand(booking.Id), CancellationToken.None));

        _context.ChangeTracker.Clear();
        (await _context.Bookings.SingleAsync()).Status.ShouldBe(BookingStatus.Confirmed);
    }

    [TestCase(Roles.Host)]
    [TestCase(Roles.Admin)]
    public async Task ShouldAllowHostOrAdminToCancelAnotherGuestsBooking(string role)
    {
        var booking = await AddBookingAsync("guest-1");

        var handler = new CancelBookingCommandHandler(_context, new TestUser("host-1", role));

        await handler.Handle(new CancelBookingCommand(booking.Id), CancellationToken.None);

        _context.ChangeTracker.Clear();
        (await _context.Bookings.SingleAsync()).Status.ShouldBe(BookingStatus.Cancelled);
    }

    private async Task<Booking> AddBookingAsync(string guestUserId)
    {
        var booking = TestDatabase.CreateBooking(guestUserId);

        _context.Bookings.Add(booking);

        await _context.SaveChangesAsync();

        return booking;
    }
}
