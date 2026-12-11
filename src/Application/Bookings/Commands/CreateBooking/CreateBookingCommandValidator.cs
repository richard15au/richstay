namespace RichStay.Application.Bookings.Commands.CreateBooking;

public class CreateBookingCommandValidator : AbstractValidator<CreateBookingCommand>
{
    public CreateBookingCommandValidator()
    {
        RuleFor(v => v.PropertyId)
            .GreaterThan(0);

        RuleFor(v => v.GuestName)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(v => v.GuestEmail)
            .NotEmpty()
            .EmailAddress()
            .MaximumLength(200);

        RuleFor(v => v.GuestsCount)
            .GreaterThanOrEqualTo(1);

        RuleFor(v => v.CheckOutDate)
            .GreaterThan(v => v.CheckInDate)
            .WithMessage("'CheckOutDate' must be after 'CheckInDate'.");
    }
}
