using RichStay.Application.Common.Exceptions;
using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Enums;

namespace RichStay.Application.Bookings.Commands.CancelBooking;

public record CancelBookingCommand(int Id) : IRequest;

public class CancelBookingCommandHandler : IRequestHandler<CancelBookingCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public CancelBookingCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(CancelBookingCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.Bookings
            .FindAsync(new object[] { request.Id }, cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        if (!_user.IsHostOrAdmin && !string.Equals(entity.GuestUserId, _user.Id, StringComparison.Ordinal))
        {
            throw new ForbiddenAccessException();
        }

        entity.Status = BookingStatus.Cancelled;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
