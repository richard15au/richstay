using RichStay.Domain.Entities;

namespace RichStay.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<TodoList> TodoLists { get; }

    DbSet<TodoItem> TodoItems { get; }

    DbSet<Property> Properties { get; }

    DbSet<Booking> Bookings { get; }

    DbSet<GuestRequest> GuestRequests { get; }

    DbSet<ChatSession> ChatSessions { get; }

    DbSet<ChatMessage> ChatMessages { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
