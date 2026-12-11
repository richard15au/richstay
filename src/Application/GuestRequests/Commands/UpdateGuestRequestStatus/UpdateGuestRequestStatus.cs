using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Enums;

namespace RichStay.Application.GuestRequests.Commands.UpdateGuestRequestStatus;

public record UpdateGuestRequestStatusCommand(int Id, GuestRequestStatus Status, string? StaffResponse) : IRequest;

public class UpdateGuestRequestStatusCommandHandler : IRequestHandler<UpdateGuestRequestStatusCommand>
{
    private readonly IApplicationDbContext _context;

    public UpdateGuestRequestStatusCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task Handle(UpdateGuestRequestStatusCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.GuestRequests
            .FindAsync(new object[] { request.Id }, cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        entity.Status = request.Status;
        entity.StaffResponse = request.StaffResponse;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
