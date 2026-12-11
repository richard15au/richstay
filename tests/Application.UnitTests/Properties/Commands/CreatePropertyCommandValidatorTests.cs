using RichStay.Application.Properties.Commands.CreateProperty;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.Properties.Commands;

public class CreatePropertyCommandValidatorTests
{
    private readonly CreatePropertyCommandValidator _validator = new();

    [Test]
    public void ShouldAcceptValidCommand()
    {
        _validator.Validate(CreateValidCommand()).IsValid.ShouldBeTrue();
    }

    [Test]
    public void ShouldAcceptBoundaryValues()
    {
        var command = CreateValidCommand() with { PricePerNight = 0.01m, MaxGuests = 20, Bedrooms = 20 };

        _validator.Validate(command).IsValid.ShouldBeTrue();

        _validator.Validate(command with { MaxGuests = 1, Bedrooms = 1 }).IsValid.ShouldBeTrue();
    }

    [TestCase("")]
    [TestCase(" ")]
    public void ShouldRejectEmptyName(string name)
    {
        ShouldHaveError(CreateValidCommand() with { Name = name }, nameof(CreatePropertyCommand.Name));
    }

    [Test]
    public void ShouldRejectNameLongerThan200Characters()
    {
        ShouldHaveError(CreateValidCommand() with { Name = new string('a', 201) }, nameof(CreatePropertyCommand.Name));
    }

    [TestCase("")]
    [TestCase(" ")]
    public void ShouldRejectEmptyLocation(string location)
    {
        ShouldHaveError(CreateValidCommand() with { Location = location }, nameof(CreatePropertyCommand.Location));
    }

    [Test]
    public void ShouldRejectLocationLongerThan200Characters()
    {
        ShouldHaveError(CreateValidCommand() with { Location = new string('a', 201) }, nameof(CreatePropertyCommand.Location));
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void ShouldRejectNonPositivePricePerNight(decimal pricePerNight)
    {
        ShouldHaveError(CreateValidCommand() with { PricePerNight = pricePerNight }, nameof(CreatePropertyCommand.PricePerNight));
    }

    [TestCase(0)]
    [TestCase(21)]
    public void ShouldRejectMaxGuestsOutOfRange(int maxGuests)
    {
        ShouldHaveError(CreateValidCommand() with { MaxGuests = maxGuests }, nameof(CreatePropertyCommand.MaxGuests));
    }

    [TestCase(0)]
    [TestCase(21)]
    public void ShouldRejectBedroomsOutOfRange(int bedrooms)
    {
        ShouldHaveError(CreateValidCommand() with { Bedrooms = bedrooms }, nameof(CreatePropertyCommand.Bedrooms));
    }

    private void ShouldHaveError(CreatePropertyCommand command, string propertyName)
    {
        var result = _validator.Validate(command);

        result.IsValid.ShouldBeFalse();
        result.Errors.ShouldContain(e => e.PropertyName == propertyName);
    }

    private static CreatePropertyCommand CreateValidCommand() => new()
    {
        Name = "Harbourview Penthouse",
        Location = "Sydney, Australia",
        Description = "A light-filled penthouse above Circular Quay.",
        PricePerNight = 480m,
        MaxGuests = 6,
        Bedrooms = 3,
        ImageUrl = "https://images.example.com/harbourview.jpg",
        Amenities = "Wi-Fi,Pool,Ocean View",
        CheckInPolicy = "Check-in from 3:00 PM.",
        HouseRules = "No smoking, no pets and no parties.",
        CancellationPolicy = "Free cancellation up to 14 days before check-in."
    };
}
