using RichStay.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace RichStay.Infrastructure.Data.Configurations;

public class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.Property(b => b.BookingReference)
            .HasMaxLength(32)
            .IsRequired();

        builder.HasIndex(b => b.BookingReference)
            .IsUnique();

        builder.Property(b => b.GuestUserId)
            .HasMaxLength(128)
            .IsRequired();

        builder.Property(b => b.GuestName)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(b => b.GuestEmail)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(b => b.TotalPrice)
            .HasPrecision(18, 2);

        builder.HasOne(b => b.Property)
            .WithMany(p => p.Bookings)
            .HasForeignKey(b => b.PropertyId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
