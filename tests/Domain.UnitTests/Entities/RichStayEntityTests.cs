using RichStay.Domain.Entities;
using RichStay.Domain.Enums;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Domain.UnitTests.Entities;

public class RichStayEntityTests
{
    [Test]
    public void PropertyDefaultsToActiveWithEmptyCollectionsAndStrings()
    {
        var property = new Property();

        property.IsActive.ShouldBeTrue();
        property.Name.ShouldBeEmpty();
        property.Amenities.ShouldBeEmpty();
        property.Bookings.ShouldBeEmpty();
    }

    [Test]
    public void BookingDefaultsToConfirmedWithEmptyGuestRequests()
    {
        var booking = new Booking();

        booking.Status.ShouldBe(BookingStatus.Confirmed);
        booking.BookingReference.ShouldBeEmpty();
        booking.GuestRequests.ShouldBeEmpty();
    }

    [Test]
    public void GuestRequestDefaultsToOpenWithoutStaffResponse()
    {
        var request = new GuestRequest();

        request.Status.ShouldBe(GuestRequestStatus.Open);
        request.RequestType.ShouldBe(GuestRequestType.LateCheckout);
        request.Notes.ShouldBeEmpty();
        request.StaffResponse.ShouldBeNull();
    }

    [Test]
    public void ChatSessionAndMessagesStartEmpty()
    {
        var session = new ChatSession();

        session.UserId.ShouldBeEmpty();
        session.Messages.ShouldBeEmpty();
        new ChatMessage().Role.ShouldBe(ChatRole.User);
    }
}
