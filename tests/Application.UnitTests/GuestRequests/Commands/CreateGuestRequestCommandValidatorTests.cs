using RichStay.Application.GuestRequests.Commands.CreateGuestRequest;
using RichStay.Domain.Enums;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.GuestRequests.Commands;

public class CreateGuestRequestCommandValidatorTests
{
    private readonly CreateGuestRequestCommandValidator _validator = new();

    [Test]
    public void ShouldAcceptValidCommand()
    {
        _validator.Validate(CreateValidCommand()).IsValid.ShouldBeTrue();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void ShouldRejectNonPositiveBookingId(int bookingId)
    {
        ShouldHaveError(CreateValidCommand() with { BookingId = bookingId }, nameof(CreateGuestRequestCommand.BookingId));
    }

    [TestCase("")]
    [TestCase(" ")]
    public void ShouldRejectEmptyNotes(string notes)
    {
        ShouldHaveError(CreateValidCommand() with { Notes = notes }, nameof(CreateGuestRequestCommand.Notes));
    }

    [Test]
    public void ShouldRejectNotesLongerThan1000Characters()
    {
        ShouldHaveError(CreateValidCommand() with { Notes = new string('a', 1001) }, nameof(CreateGuestRequestCommand.Notes));
    }

    private void ShouldHaveError(CreateGuestRequestCommand command, string propertyName)
    {
        var result = _validator.Validate(command);

        result.IsValid.ShouldBeFalse();
        result.Errors.ShouldContain(e => e.PropertyName == propertyName);
    }

    private static CreateGuestRequestCommand CreateValidCommand() => new(
        BookingId: 1,
        RequestType: GuestRequestType.LateCheckout,
        Notes: "We would like to check out at 2:00 PM on the 18th to catch an evening flight.");
}
