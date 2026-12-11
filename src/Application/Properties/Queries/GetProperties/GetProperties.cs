using RichStay.Application.Common.Interfaces;

namespace RichStay.Application.Properties.Queries.GetProperties;

public record GetPropertiesQuery(string? Location = null, decimal? MaxPrice = null, int? MinGuests = null) : IRequest<List<PropertyDto>>;

public class GetPropertiesQueryHandler : IRequestHandler<GetPropertiesQuery, List<PropertyDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetPropertiesQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<PropertyDto>> Handle(GetPropertiesQuery request, CancellationToken cancellationToken)
    {
        var query = _context.Properties
            .AsNoTracking()
            .Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(request.Location))
        {
            var location = request.Location.ToLower();

            query = query.Where(p => p.Location.ToLower().Contains(location) || p.Name.ToLower().Contains(location));
        }

        if (request.MaxPrice.HasValue)
        {
            query = query.Where(p => p.PricePerNight <= request.MaxPrice);
        }

        if (request.MinGuests.HasValue)
        {
            query = query.Where(p => p.MaxGuests >= request.MinGuests);
        }

        return await query
            .OrderBy(p => p.PricePerNight)
            .ProjectTo<PropertyDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
