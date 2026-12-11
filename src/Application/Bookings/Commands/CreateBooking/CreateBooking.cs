using FluentValidation.Results;
using RichStay.Application.Bookings.Queries;
using RichStay.Application.Common.Interfaces;
using RichStay.Domain.Entities;
using RichStay.Domain.Enums;
using ValidationException = RichStay.Application.Common.Exceptions.ValidationException;

namespace RichStay.Application.Bookings.Commands.CreateBooking;

public record CreateBookingCommand(int PropertyId, string GuestName, string GuestEmail, DateOnly CheckInDate, DateOnly CheckOutDate, int GuestsCount) : IRequest<BookingDto>;

public class CreateBookingCommandHandler : IRequestHandler<CreateBookingCommand, BookingDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;
    private readonly IUser _user;

    public CreateBookingCommandHandler(IApplicationDbContext context, IMapper mapper, IUser user)
    {
        _context = context;
        _mapper = mapper;
        _user = user;
    }

    public async Task<BookingDto> Handle(CreateBookingCommand request, CancellationToken cancellationToken)
    {
        var guestUserId = _user.Id;

        if (string.IsNullOrEmpty(guestUserId))
        {
            throw new UnauthorizedAccessException();
        }

        var property = await _context.Properties
            .FindAsync(new object[] { request.PropertyId }, cancellationToken);

        Guard.Against.NotFound(request.PropertyId, property);

        if (request.GuestsCount > property.MaxGuests)
        {
            throw new ValidationException(new List<ValidationFailure>
            {
                new(nameof(request.GuestsCount), $"This property sleeps a maximum of {property.MaxGuests} guests.")
            });
        }

        var isAlreadyBooked = await _context.Bookings
            .AnyAsync(b => b.PropertyId == request.PropertyId
                && b.Status != BookingStatus.Cancelled
                && b.CheckInDate < request.CheckOutDate
                && b.CheckOutDate > request.CheckInDate, cancellationToken);

        if (isAlreadyBooked)
        {
            throw new ValidationException(new List<ValidationFailure>
            {
                new(nameof(request.CheckInDate), "This property is already booked for the selected dates.")
            });
        }

        var nights = request.CheckOutDate.DayNumber - request.CheckInDate.DayNumber;

        var entity = new Booking
        {
            BookingReference = await NewBookingReferenceAsync(cancellationToken),
            Property = property,
            PropertyId = request.PropertyId,
            GuestUserId = guestUserId,
            GuestName = request.GuestName,
            GuestEmail = request.GuestEmail,
            CheckInDate = request.CheckInDate,
            CheckOutDate = request.CheckOutDate,
            GuestsCount = request.GuestsCount,
            TotalPrice = nights * property.PricePerNight,
            Status = BookingStatus.Confirmed
        };

        _context.Bookings.Add(entity);

        await _context.SaveChangesAsync(cancellationToken);

        return _mapper.Map<BookingDto>(entity);
    }

    private async Task<string> NewBookingReferenceAsync(CancellationToken cancellationToken)
    {
        while (true)
        {
            var bookingReference = $"RS-{DateTime.UtcNow.Year}-{Random.Shared.Next(1000, 9999)}";

            if (!await _context.Bookings.AnyAsync(b => b.BookingReference == bookingReference, cancellationToken))
            {
                return bookingReference;
            }
        }
    }
}
