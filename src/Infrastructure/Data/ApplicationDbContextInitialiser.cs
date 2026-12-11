using RichStay.Domain.Constants;
using RichStay.Domain.Entities;
using RichStay.Domain.Enums;
using RichStay.Infrastructure.Identity;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace RichStay.Infrastructure.Data;

public static class InitialiserExtensions
{
    public static async Task InitialiseDatabaseAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();

        var initialiser = scope.ServiceProvider.GetRequiredService<ApplicationDbContextInitialiser>();

        await initialiser.InitialiseAsync();
        await initialiser.SeedAsync();
    }
}

public class ApplicationDbContextInitialiser
{
    private readonly ILogger<ApplicationDbContextInitialiser> _logger;
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;

    public ApplicationDbContextInitialiser(ILogger<ApplicationDbContextInitialiser> logger, ApplicationDbContext context, UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager)
    {
        _logger = logger;
        _context = context;
        _userManager = userManager;
        _roleManager = roleManager;
    }

    public async Task InitialiseAsync()
    {
        try
        {
            // See https://jasontaylor.dev/ef-core-database-initialisation-strategies
            await _context.Database.EnsureDeletedAsync();
            await _context.Database.EnsureCreatedAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while initialising the database.");
            throw;
        }
    }

    public async Task SeedAsync()
    {
        try
        {
            await TrySeedAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while seeding the database.");
            throw;
        }
    }

    public async Task TrySeedAsync()
    {
        // Default roles
        var administratorRole = new IdentityRole(Roles.Administrator);

        if (_roleManager.Roles.All(r => r.Name != administratorRole.Name))
        {
            await _roleManager.CreateAsync(administratorRole);
        }

        // Default users
        var administrator = new ApplicationUser { UserName = "administrator@localhost", Email = "administrator@localhost" };

        if (_userManager.Users.All(u => u.UserName != administrator.UserName))
        {
            await _userManager.CreateAsync(administrator, "Administrator1!");
            if (!string.IsNullOrWhiteSpace(administratorRole.Name))
            {
                await _userManager.AddToRolesAsync(administrator, new [] { administratorRole.Name });
            }
        }

        // Default data
        // Seed, if necessary
        if (!_context.TodoLists.Any())
        {
            _context.TodoLists.Add(new TodoList
            {
                Title = "Todo List",
                Items =
                {
                    new TodoItem { Title = "Make a todo list 📃" },
                    new TodoItem { Title = "Check off the first item ✅" },
                    new TodoItem { Title = "Realise you've already done two things on the list! 🤯"},
                    new TodoItem { Title = "Reward yourself with a nice, long nap 🏆" },
                }
            });

            await _context.SaveChangesAsync();
        }

        // Sample stays
        if (!_context.Properties.Any())
        {
            const string hostUserId = "demo-host-1";
            const string standardCheckIn = "Check-in from 3:00 PM, check-out by 11:00 AM. Self check-in with a smart lock; your code is sent 24 hours before arrival.";
            const string standardRules = "No smoking, no pets and no parties or events. Quiet hours are 10:00 PM to 7:00 AM. Only registered guests may stay overnight.";
            const string standardCancellation = "Free cancellation up to 14 days before check-in. 50% refund up to 7 days before check-in. No refund within 7 days of check-in.";

            var harbourview = new Property
            {
                Name = "Harbourview Penthouse",
                Location = "Sydney, Australia",
                Description = "A light-filled penthouse above Circular Quay with floor-to-ceiling windows framing the Opera House and Harbour Bridge. The open-plan living room opens onto a wraparound terrace with an outdoor dining setting.",
                PricePerNight = 480m,
                MaxGuests = 6,
                Bedrooms = 3,
                ImageUrl = "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
                Amenities = "Wi-Fi,Pool,Ocean View,Kitchen,Gym,Parking,Air Conditioning",
                CheckInPolicy = standardCheckIn,
                HouseRules = standardRules,
                CancellationPolicy = standardCancellation,
                HostUserId = hostUserId
            };

            var fitzroy = new Property
            {
                Name = "Fitzroy Loft",
                Location = "Melbourne, Australia",
                Description = "A converted warehouse loft on Gertrude Street with exposed brick, polished concrete floors and a mezzanine bedroom. Cafes, galleries and the city tram are a short walk away.",
                PricePerNight = 265m,
                MaxGuests = 4,
                Bedrooms = 2,
                ImageUrl = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
                Amenities = "Wi-Fi,Kitchen,Washer,Heating,Workspace,Pet Friendly",
                CheckInPolicy = standardCheckIn,
                HouseRules = standardRules,
                CancellationPolicy = standardCancellation,
                HostUserId = hostUserId
            };

            var coastalVilla = new Property
            {
                Name = "Coastal Villa",
                Location = "Byron Bay, Australia",
                Description = "A barefoot-luxury villa set among palm trees two minutes from Wategos Beach. Loungers line the private pool, and the covered deck has a barbecue for long summer evenings.",
                PricePerNight = 395m,
                MaxGuests = 8,
                Bedrooms = 4,
                ImageUrl = "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80",
                Amenities = "Wi-Fi,Pool,Beach Access,Kitchen,Air Conditioning,Barbecue,Free Parking",
                CheckInPolicy = standardCheckIn,
                HouseRules = standardRules,
                CancellationPolicy = standardCancellation,
                HostUserId = hostUserId
            };

            var alpineChalet = new Property
            {
                Name = "Alpine Chalet",
                Location = "Queenstown, New Zealand",
                Description = "A cedar chalet on the slopes above Lake Wakatipu with a wood-burning fireplace and a hot tub looking towards the Remarkables. Ski storage and a drying room keep gear ready for the mountain.",
                PricePerNight = 340m,
                MaxGuests = 6,
                Bedrooms = 3,
                ImageUrl = "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80",
                Amenities = "Wi-Fi,Fireplace,Hot Tub,Kitchen,Ski Storage,Heating,Free Parking",
                CheckInPolicy = standardCheckIn,
                HouseRules = standardRules,
                CancellationPolicy = standardCancellation,
                HostUserId = hostUserId
            };

            var machiya = new Property
            {
                Name = "Machiya Retreat",
                Location = "Kyoto, Japan",
                Description = "A restored machiya townhouse in Gion with tatami rooms, a cedar bath and a moss garden courtyard. Sliding shoji screens and warm timber throughout make for a quiet, traditional stay.",
                PricePerNight = 225m,
                MaxGuests = 4,
                Bedrooms = 2,
                ImageUrl = "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80",
                Amenities = "Wi-Fi,Garden,Kitchen,Washer,Heating,Bathtub",
                CheckInPolicy = standardCheckIn,
                HouseRules = standardRules,
                CancellationPolicy = standardCancellation,
                HostUserId = hostUserId
            };

            var surfersSuite = new Property
            {
                Name = "Surfers Ocean Suite",
                Location = "Gold Coast, Australia",
                Description = "A bright one-bedroom suite on the 18th floor with uninterrupted Pacific views from the balcony. The building has direct beach access, a lagoon pool and a gym.",
                PricePerNight = 165m,
                MaxGuests = 2,
                Bedrooms = 1,
                ImageUrl = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
                Amenities = "Wi-Fi,Pool,Ocean View,Air Conditioning,Gym,Beach Access",
                CheckInPolicy = standardCheckIn,
                HouseRules = standardRules,
                CancellationPolicy = standardCancellation,
                HostUserId = hostUserId
            };

            var properties = new List<Property> { harbourview, fitzroy, coastalVilla, alpineChalet, machiya, surfersSuite };

            var booking1 = new Booking
            {
                BookingReference = "RS-2026-1001",
                Property = harbourview,
                GuestUserId = "demo-guest-1",
                GuestName = "Ava Thompson",
                GuestEmail = "ava.thompson@example.com",
                CheckInDate = new DateOnly(2026, 2, 14),
                CheckOutDate = new DateOnly(2026, 2, 18),
                GuestsCount = 2,
                TotalPrice = 1920m,
                Status = BookingStatus.Confirmed
            };

            var booking2 = new Booking
            {
                BookingReference = "RS-2026-1002",
                Property = coastalVilla,
                GuestUserId = "demo-guest-2",
                GuestName = "Liam Chen",
                GuestEmail = "liam.chen@example.com",
                CheckInDate = new DateOnly(2026, 3, 2),
                CheckOutDate = new DateOnly(2026, 3, 7),
                GuestsCount = 6,
                TotalPrice = 1975m,
                Status = BookingStatus.Confirmed
            };

            var booking3 = new Booking
            {
                BookingReference = "RS-2026-1003",
                Property = machiya,
                GuestUserId = "demo-guest-1",
                GuestName = "Ava Thompson",
                GuestEmail = "ava.thompson@example.com",
                CheckInDate = new DateOnly(2026, 4, 10),
                CheckOutDate = new DateOnly(2026, 4, 13),
                GuestsCount = 2,
                TotalPrice = 675m,
                Status = BookingStatus.Pending
            };

            var booking4 = new Booking
            {
                BookingReference = "RS-2026-1004",
                Property = alpineChalet,
                GuestUserId = "demo-guest-1",
                GuestName = "Ava Thompson",
                GuestEmail = "ava.thompson@example.com",
                CheckInDate = new DateOnly(2026, 6, 20),
                CheckOutDate = new DateOnly(2026, 6, 27),
                GuestsCount = 4,
                TotalPrice = 2380m,
                Status = BookingStatus.Confirmed
            };

            _context.Properties.AddRange(properties);
            _context.Bookings.AddRange(booking1, booking2, booking3, booking4);
            _context.GuestRequests.AddRange(
                new GuestRequest
                {
                    Booking = booking1,
                    RequestType = GuestRequestType.LateCheckout,
                    Notes = "We would like to check out at 2:00 PM on the 18th to catch an evening flight to Auckland.",
                    Status = GuestRequestStatus.Open
                },
                new GuestRequest
                {
                    Booking = booking2,
                    RequestType = GuestRequestType.AirportPickup,
                    Notes = "Six guests arriving on QF612 at 9:40 AM; please arrange two cars with child seats.",
                    Status = GuestRequestStatus.InProgress,
                    StaffResponse = "Two cars booked with drivers confirmed; details will be sent the day before arrival."
                },
                new GuestRequest
                {
                    Booking = booking4,
                    RequestType = GuestRequestType.Housekeeping,
                    Notes = "Extra towels and firewood for the first night, please.",
                    Status = GuestRequestStatus.Open
                });

            await _context.SaveChangesAsync();
        }
    }
}
