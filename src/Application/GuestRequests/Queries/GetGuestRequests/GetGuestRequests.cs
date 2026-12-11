using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.GuestRequests.Queries.GetGuestRequests;

public record GetGuestRequestsQuery(int? BookingId = null) : IRequest<List<GuestRequestDto>>;

public class GetGuestRequestsQueryHandler : IRequestHandler<GetGuestRequestsQuery, List<GuestRequestDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetGuestRequestsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<GuestRequestDto>> Handle(GetGuestRequestsQuery request, CancellationToken cancellationToken)
    {
        var query = _context.GuestRequests.AsNoTracking();

        if (request.BookingId.HasValue)
        {
            query = query.Where(r => r.BookingId == request.BookingId);
        }

        return await query
            .OrderByDescending(r => r.Created)
            .ProjectTo<GuestRequestDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
