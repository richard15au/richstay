using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Entities;
using RichStay.Domain.Enums;

namespace RichStay.Application.GuestRequests.Commands.CreateGuestRequest;

public record CreateGuestRequestCommand(int BookingId, GuestRequestType RequestType, string Notes) : IRequest<int>;

public class CreateGuestRequestCommandHandler : IRequestHandler<CreateGuestRequestCommand, int>
{
    private readonly IApplicationDbContext _context;

    public CreateGuestRequestCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> Handle(CreateGuestRequestCommand request, CancellationToken cancellationToken)
    {
        var booking = await _context.Bookings
            .FindAsync(new object[] { request.BookingId }, cancellationToken);

        Guard.Against.NotFound(request.BookingId, booking);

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
