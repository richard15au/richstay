using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.Bookings.Queries.GetAllBookings;

public record GetAllBookingsQuery : IRequest<List<BookingDto>>;

public class GetAllBookingsQueryHandler : IRequestHandler<GetAllBookingsQuery, List<BookingDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetAllBookingsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<BookingDto>> Handle(GetAllBookingsQuery request, CancellationToken cancellationToken)
    {
        return await _context.Bookings
            .AsNoTracking()
            .OrderByDescending(b => b.Created)
            .ProjectTo<BookingDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
