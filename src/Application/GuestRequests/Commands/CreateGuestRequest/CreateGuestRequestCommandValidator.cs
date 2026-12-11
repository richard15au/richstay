namespace RichStay.Application.GuestRequests.Commands.CreateGuestRequest;

public class CreateGuestRequestCommandValidator : AbstractValidator<CreateGuestRequestCommand>
{
    public CreateGuestRequestCommandValidator()
    {
        RuleFor(v => v.BookingId)
            .GreaterThan(0);

        RuleFor(v => v.Notes)
            .NotEmpty()
            .MaximumLength(1000);
    }
}
