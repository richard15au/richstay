using RichStay.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace RichStay.Infrastructure.Data.Configurations;

public class GuestRequestConfiguration : IEntityTypeConfiguration<GuestRequest>
{
    public void Configure(EntityTypeBuilder<GuestRequest> builder)
    {
        builder.Property(r => r.Notes)
            .HasMaxLength(1000)
            .IsRequired();

        builder.Property(r => r.StaffResponse)
            .HasMaxLength(1000);

        builder.HasOne(r => r.Booking)
            .WithMany(b => b.GuestRequests)
            .HasForeignKey(r => r.BookingId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
