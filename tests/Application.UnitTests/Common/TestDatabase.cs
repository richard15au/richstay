using RichStay.Domain.Entities;
using RichStay.Domain.Enums;
using RichStay.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace RichStay.Application.UnitTests.Common;

internal static class TestDatabase
{
    public static ApplicationDbContext CreateContext()
        => new(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options);

    public static Booking CreateBooking(string guestUserId, string bookingReference = "RS-2026-1001") => new()
    {
        BookingReference = bookingReference,
        Property = new Property
        {
            Name = "Harbourview Penthouse",
            Location = "Sydney, Australia",
            PricePerNight = 480m,
            MaxGuests = 6,
            Bedrooms = 3
        },
        GuestUserId = guestUserId,
        GuestName = "Ava Thompson",
        GuestEmail = "ava.thompson@example.com",
        CheckInDate = new DateOnly(2026, 2, 14),
        CheckOutDate = new DateOnly(2026, 2, 18),
        GuestsCount = 2,
        TotalPrice = 1920m,
        Status = BookingStatus.Confirmed
    };
}
