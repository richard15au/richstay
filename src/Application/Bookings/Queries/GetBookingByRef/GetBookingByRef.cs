using RichStay.Application.Common.Exceptions;
using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.Bookings.Queries.GetBookingByRef;

public record GetBookingByRefQuery(string BookingReference) : IRequest<BookingDto>;

public class GetBookingByRefQueryHandler : IRequestHandler<GetBookingByRefQuery, BookingDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;
    private readonly IUser _user;

    public GetBookingByRefQueryHandler(IApplicationDbContext context, IMapper mapper, IUser user)
    {
        _context = context;
        _mapper = mapper;
        _user = user;
    }

    public async Task<BookingDto> Handle(GetBookingByRefQuery request, CancellationToken cancellationToken)
    {
        var bookingReference = request.BookingReference.ToLower();

        var booking = await _context.Bookings
            .AsNoTracking()
            .Include(b => b.Property)
            .Include(b => b.GuestRequests)
            .FirstOrDefaultAsync(b => b.BookingReference.ToLower() == bookingReference, cancellationToken);

        Guard.Against.NotFound(request.BookingReference, booking);

        if (!_user.IsHostOrAdmin && !string.Equals(booking.GuestUserId, _user.Id, StringComparison.Ordinal))
        {
            throw new ForbiddenAccessException();
        }

        return _mapper.Map<BookingDto>(booking);
    }
}
