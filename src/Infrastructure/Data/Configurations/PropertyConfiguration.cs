using RichStay.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace RichStay.Infrastructure.Data.Configurations;

public class PropertyConfiguration : IEntityTypeConfiguration<Property>
{
    public void Configure(EntityTypeBuilder<Property> builder)
    {
        builder.Property(p => p.Name)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(p => p.Location)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(p => p.Description)
            .HasMaxLength(2000);

        builder.Property(p => p.PricePerNight)
            .HasPrecision(18, 2);

        builder.Property(p => p.ImageUrl)
            .HasMaxLength(500);

        builder.Property(p => p.Amenities)
            .HasMaxLength(500);

        builder.Property(p => p.CheckInPolicy)
            .HasMaxLength(2000);

        builder.Property(p => p.HouseRules)
            .HasMaxLength(2000);

        builder.Property(p => p.CancellationPolicy)
            .HasMaxLength(2000);

        builder.Property(p => p.HostUserId)
            .HasMaxLength(128);
    }
}
