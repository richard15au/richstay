using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Enums;

namespace RichStay.Application.Bookings.Commands.CancelBooking;

public record CancelBookingCommand(int Id) : IRequest;

public class CancelBookingCommandHandler : IRequestHandler<CancelBookingCommand>
{
    private readonly IApplicationDbContext _context;

    public CancelBookingCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task Handle(CancelBookingCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.Bookings
            .FindAsync(new object[] { request.Id }, cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        entity.Status = BookingStatus.Cancelled;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
