using AlMostafa.Domain.Catalog;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AlMostafa.Infrastructure.Persistence.Configurations;

internal sealed class FeaturedFabricsSettingsConfiguration : IEntityTypeConfiguration<FeaturedFabricsSettings>
{
    public void Configure(EntityTypeBuilder<FeaturedFabricsSettings> b)
    {
        b.ToTable("featured_fabrics_settings");
        b.HasKey(s => s.Id);
        b.Property(s => s.Id).ValueGeneratedNever();
        b.Property(s => s.Slot1FabricId).HasMaxLength(Fabric.MaxIdLength);
        b.Property(s => s.Slot2FabricId).HasMaxLength(Fabric.MaxIdLength);
        b.Property(s => s.Slot3FabricId).HasMaxLength(Fabric.MaxIdLength);
        b.Property(s => s.LastManualUpdateAt);
        b.Property(s => s.UpdatedAt);
        b.Ignore(s => s.SavedFabricIds);
    }
}
