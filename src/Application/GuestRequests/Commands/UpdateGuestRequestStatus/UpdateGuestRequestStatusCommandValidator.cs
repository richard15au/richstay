namespace RichStay.Application.GuestRequests.Commands.UpdateGuestRequestStatus;

public class UpdateGuestRequestStatusCommandValidator : AbstractValidator<UpdateGuestRequestStatusCommand>
{
    public UpdateGuestRequestStatusCommandValidator()
    {
        RuleFor(v => v.Id)
            .GreaterThan(0);

        RuleFor(v => v.Status)
            .IsInEnum();

        RuleFor(v => v.StaffResponse)
            .MaximumLength(1000);
    }
}
