using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Entities;

namespace RichStay.Application.Properties.Commands.CreateProperty;

public record CreatePropertyCommand : IRequest<int>
{
    public string Name { get; init; } = string.Empty;

    public string Location { get; init; } = string.Empty;

    public string Description { get; init; } = string.Empty;

    public decimal PricePerNight { get; init; }

    public int MaxGuests { get; init; }

    public int Bedrooms { get; init; }

    public string ImageUrl { get; init; } = string.Empty;

    public string Amenities { get; init; } = string.Empty;

    public string CheckInPolicy { get; init; } = string.Empty;

    public string HouseRules { get; init; } = string.Empty;

    public string CancellationPolicy { get; init; } = string.Empty;
}

public class CreatePropertyCommandHandler : IRequestHandler<CreatePropertyCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public CreatePropertyCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<int> Handle(CreatePropertyCommand request, CancellationToken cancellationToken)
    {
        var entity = new Property
        {
            Name = request.Name,
            Location = request.Location,
            Description = request.Description,
            PricePerNight = request.PricePerNight,
            MaxGuests = request.MaxGuests,
            Bedrooms = request.Bedrooms,
            ImageUrl = request.ImageUrl,
            Amenities = request.Amenities,
            CheckInPolicy = request.CheckInPolicy,
            HouseRules = request.HouseRules,
            CancellationPolicy = request.CancellationPolicy,
            HostUserId = _user.Id ?? "demo-host-1",
            IsActive = true
        };

        _context.Properties.Add(entity);

        await _context.SaveChangesAsync(cancellationToken);

        return entity.Id;
    }
}
