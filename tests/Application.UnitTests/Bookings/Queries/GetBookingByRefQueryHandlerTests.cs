using Ardalis.GuardClauses;
using RichStay.Application.Bookings.Queries.GetBookingByRef;
using RichStay.Application.Common.Exceptions;
using RichStay.Application.Common.Interfaces;
using RichStay.Application.UnitTests.Common;
using RichStay.Domain.Constants;
using RichStay.Domain.Entities;
using RichStay.Infrastructure.Data;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.Bookings.Queries;

public class GetBookingByRefQueryHandlerTests
{
    private readonly IMapper _mapper = new MapperConfiguration(config =>
        config.AddMaps(typeof(IApplicationDbContext).Assembly)).CreateMapper();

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
    public async Task ShouldReturnBookingOwnedByCurrentUser()
    {
        await AddBookingAsync("guest-1", "RS-2026-1001");

        var handler = new GetBookingByRefQueryHandler(_context, _mapper, new TestUser("guest-1", Roles.Guest));

        var booking = await handler.Handle(new GetBookingByRefQuery("rs-2026-1001"), CancellationToken.None);

        booking.BookingReference.ShouldBe("RS-2026-1001");
        booking.GuestUserId.ShouldBe("guest-1");
        booking.PropertyName.ShouldBe("Harbourview Penthouse");
    }

    [Test]
    public async Task ShouldThrowForbiddenForAnotherGuestsBooking()
    {
        await AddBookingAsync("guest-2");

        var handler = new GetBookingByRefQueryHandler(_context, _mapper, new TestUser("guest-1", Roles.Guest));

        await Should.ThrowAsync<ForbiddenAccessException>(
            () => handler.Handle(new GetBookingByRefQuery("RS-2026-1001"), CancellationToken.None));
    }

    [TestCase(Roles.Host)]
    [TestCase(Roles.Admin)]
    public async Task ShouldAllowHostOrAdminToReadAnotherGuestsBooking(string role)
    {
        await AddBookingAsync("guest-1");

        var handler = new GetBookingByRefQueryHandler(_context, _mapper, new TestUser("host-1", role));

        var booking = await handler.Handle(new GetBookingByRefQuery("RS-2026-1001"), CancellationToken.None);

        booking.GuestUserId.ShouldBe("guest-1");
    }

    [Test]
    public async Task ShouldThrowNotFoundForUnknownBookingReference()
    {
        var handler = new GetBookingByRefQueryHandler(_context, _mapper, new TestUser("guest-1", Roles.Guest));

        await Should.ThrowAsync<NotFoundException>(
            () => handler.Handle(new GetBookingByRefQuery("RS-0000-0000"), CancellationToken.None));
    }

    private async Task<Booking> AddBookingAsync(string guestUserId, string bookingReference = "RS-2026-1001")
    {
        var booking = TestDatabase.CreateBooking(guestUserId, bookingReference);

        _context.Bookings.Add(booking);

        await _context.SaveChangesAsync();

        return booking;
    }
}
