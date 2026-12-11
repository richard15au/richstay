using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.Bookings.Queries.GetMyBookings;

public record GetMyBookingsQuery : IRequest<List<BookingDto>>;

public class GetMyBookingsQueryHandler : IRequestHandler<GetMyBookingsQuery, List<BookingDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;
    private readonly IUser _user;

    public GetMyBookingsQueryHandler(IApplicationDbContext context, IMapper mapper, IUser user)
    {
        _context = context;
        _mapper = mapper;
        _user = user;
    }

    public async Task<List<BookingDto>> Handle(GetMyBookingsQuery request, CancellationToken cancellationToken)
    {
        var guestUserId = _user.Id;

        if (string.IsNullOrEmpty(guestUserId))
        {
            throw new UnauthorizedAccessException();
        }

        return await _context.Bookings
            .AsNoTracking()
            .Where(b => b.GuestUserId == guestUserId)
            .OrderByDescending(b => b.CheckInDate)
            .ProjectTo<BookingDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
