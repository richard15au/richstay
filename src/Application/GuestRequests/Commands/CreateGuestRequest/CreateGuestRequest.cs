using RichStay.Application.Common.Exceptions;
using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Entities;
using RichStay.Domain.Enums;

namespace RichStay.Application.GuestRequests.Commands.CreateGuestRequest;

public record CreateGuestRequestCommand(int BookingId, GuestRequestType RequestType, string Notes) : IRequest<int>;

public class CreateGuestRequestCommandHandler : IRequestHandler<CreateGuestRequestCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public CreateGuestRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<int> Handle(CreateGuestRequestCommand request, CancellationToken cancellationToken)
    {
        var booking = await _context.Bookings
            .FindAsync(new object[] { request.BookingId }, cancellationToken);

        Guard.Against.NotFound(request.BookingId, booking);

        if (!_user.IsHostOrAdmin && !string.Equals(booking.GuestUserId, _user.Id, StringComparison.Ordinal))
        {
            throw new ForbiddenAccessException();
        }

        var entity = new GuestRequest
        {
            BookingId = request.BookingId,
            RequestType = request.RequestType,
            Notes = request.Notes,
            Status = GuestRequestStatus.Open
        };

        _context.GuestRequests.Add(entity);

        await _context.SaveChangesAsync(cancellationToken);

        return entity.Id;
    }
}
