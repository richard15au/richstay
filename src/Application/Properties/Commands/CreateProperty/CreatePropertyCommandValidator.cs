namespace RichStay.Application.Properties.Commands.CreateProperty;

public class CreatePropertyCommandValidator : AbstractValidator<CreatePropertyCommand>
{
    public CreatePropertyCommandValidator()
    {
        RuleFor(v => v.Name)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(v => v.Location)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(v => v.PricePerNight)
            .GreaterThan(0);

        RuleFor(v => v.MaxGuests)
            .InclusiveBetween(1, 20);

        RuleFor(v => v.Bedrooms)
            .InclusiveBetween(1, 20);
    }
}
