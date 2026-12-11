using RichStay.Application.Bookings.Commands.CreateBooking;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.Bookings.Commands;

public class CreateBookingCommandValidatorTests
{
    private readonly CreateBookingCommandValidator _validator = new();

    [Test]
    public void ShouldAcceptValidCommand()
    {
        _validator.Validate(CreateValidCommand()).IsValid.ShouldBeTrue();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void ShouldRejectNonPositivePropertyId(int propertyId)
    {
        ShouldHaveError(CreateValidCommand() with { PropertyId = propertyId }, nameof(CreateBookingCommand.PropertyId));
    }

    [TestCase("")]
    [TestCase(" ")]
    public void ShouldRejectEmptyGuestName(string guestName)
    {
        ShouldHaveError(CreateValidCommand() with { GuestName = guestName }, nameof(CreateBookingCommand.GuestName));
    }

    [Test]
    public void ShouldRejectGuestNameLongerThan200Characters()
    {
        ShouldHaveError(CreateValidCommand() with { GuestName = new string('a', 201) }, nameof(CreateBookingCommand.GuestName));
    }

    [TestCase("")]
    [TestCase(" ")]
    [TestCase("not-an-email")]
    public void ShouldRejectInvalidGuestEmail(string guestEmail)
    {
        ShouldHaveError(CreateValidCommand() with { GuestEmail = guestEmail }, nameof(CreateBookingCommand.GuestEmail));
    }

    [Test]
    public void ShouldRejectGuestEmailLongerThan200Characters()
    {
        var guestEmail = $"{new string('a', 190)}@example.com";

        ShouldHaveError(CreateValidCommand() with { GuestEmail = guestEmail }, nameof(CreateBookingCommand.GuestEmail));
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void ShouldRejectNonPositiveGuestsCount(int guestsCount)
    {
        ShouldHaveError(CreateValidCommand() with { GuestsCount = guestsCount }, nameof(CreateBookingCommand.GuestsCount));
    }

    [Test]
    public void ShouldRejectCheckOutDateOnOrBeforeCheckInDate()
    {
        var command = CreateValidCommand();

        ShouldHaveError(command with { CheckOutDate = command.CheckInDate }, nameof(CreateBookingCommand.CheckOutDate));
        ShouldHaveError(command with { CheckOutDate = command.CheckInDate.AddDays(-1) }, nameof(CreateBookingCommand.CheckOutDate));
    }

    private void ShouldHaveError(CreateBookingCommand command, string propertyName)
    {
        var result = _validator.Validate(command);

        result.IsValid.ShouldBeFalse();
        result.Errors.ShouldContain(e => e.PropertyName == propertyName);
    }

    private static CreateBookingCommand CreateValidCommand() => new(
        PropertyId: 1,
        GuestName: "Ava Thompson",
        GuestEmail: "ava.thompson@example.com",
        CheckInDate: new DateOnly(2026, 2, 14),
        CheckOutDate: new DateOnly(2026, 2, 18),
        GuestsCount: 2);
}
