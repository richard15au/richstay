using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.Bookings.Queries.GetBookingByRef;

public record GetBookingByRefQuery(string BookingReference) : IRequest<BookingDto>;

public class GetBookingByRefQueryHandler : IRequestHandler<GetBookingByRefQuery, BookingDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetBookingByRefQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<BookingDto> Handle(GetBookingByRefQuery request, CancellationToken cancellationToken)
    {
        var bookingReference = request.BookingReference.ToLower();

        var dto = await _context.Bookings
            .AsNoTracking()
            .Where(b => b.BookingReference.ToLower() == bookingReference)
            .ProjectTo<BookingDto>(_mapper.ConfigurationProvider)
            .FirstOrDefaultAsync(cancellationToken);

        Guard.Against.NotFound(request.BookingReference, dto);

        return dto;
    }
}
