using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AlMostafa.Infrastructure.Persistence.Configurations;

internal sealed class FabricConfiguration : IEntityTypeConfiguration<Fabric>
{
    public const string LinkIndex = "ux_fabrics_system_fabric_id";

    public void Configure(EntityTypeBuilder<Fabric> b)
    {
        b.ToTable("fabrics");
        b.HasKey(f => f.Id);
        b.Property(f => f.Id).HasMaxLength(Fabric.MaxIdLength);

        Localized(b.ComplexProperty(f => f.Name), "name", Fabric.MaxNameLength);
        Localized(b.ComplexProperty(f => f.Description), "description", Fabric.MaxDescriptionLength);

        Attribute(b.ComplexProperty(f => f.Color), "color");
        Attribute(b.ComplexProperty(f => f.Material), "material");
        Attribute(b.ComplexProperty(f => f.Pattern), "pattern");

        // Photos are an ordered value list that is always loaded with the fabric -> a single JSON column.
        b.ComplexProperty(f => f.Specifications, spec =>
        {
            Localized(spec.ComplexProperty(x => x.Composition), "composition", FabricSpecifications.MaxTextLength);
            Localized(spec.ComplexProperty(x => x.Care), "care", FabricSpecifications.MaxTextLength);
            spec.Property(x => x.WidthCm).HasColumnName("width_cm").HasPrecision(5, 1);
            spec.Property(x => x.WeightGsm).HasColumnName("weight_gsm");
            spec.Property(x => x.Season).HasColumnName("season").HasMaxLength(32);
        });

        // Mapped through the private list field so the domain can keep exposing a read-only collection.
        b.Ignore(f => f.Photos);
        b.Ignore(f => f.PrimaryPhoto);
        b.ComplexCollection<List<FabricPhoto>, FabricPhoto>("_photos", photos =>
        {
            photos.ToJson("photos");
            photos.Property(p => p.Src);
            photos.Property(p => p.Alt);
        });

        b.ComplexProperty(f => f.HoverPhoto, hover =>
        {
            hover.Property(p => p.Src).HasColumnName("hover_photo_src").HasMaxLength(FabricPhoto.MaxSrcLength);
            hover.Property(p => p.Alt).HasColumnName("hover_photo_alt").HasMaxLength(FabricPhoto.MaxAltLength);
        });
        b.Property(f => f.HoverSwapEnabled).HasDefaultValue(true).IsRequired();
        b.Property(f => f.WebsitePricePerMeter).HasColumnName("website_price_per_meter").HasPrecision(12, 2);
        b.Ignore(f => f.EffectivePricePerMeter);

        // The shop system's fabric (dbo.v_website_fabrics): price, availability, category and listing come from it.
        // No foreign key: the system owns its tables and may replace their rows (full upload from the shop).
        b.HasOne(f => f.System).WithMany().HasForeignKey(f => f.SystemFabricId).IsRequired(false);
        b.HasIndex(f => f.SystemFabricId).IsUnique().HasDatabaseName(LinkIndex).HasFilter("system_fabric_id IS NOT NULL");

        // Default catalogue order (and admin list).
        b.HasIndex(f => f.CreatedAt);

        // Search: one normalised column matched with LIKE '%term%' (nvarchar(max): not indexable on SQL Server).
        b.Property(f => f.SearchText).HasMaxLength(SearchText.MaxLength).IsRequired().HasDefaultValue(string.Empty);
    }

    private static void Localized(ComplexPropertyBuilder<LocalizedText> text, string prefix, int maxLength)
    {
        text.Property(t => t.Ar).HasColumnName(prefix + "_ar").HasMaxLength(maxLength).IsRequired();
        text.Property(t => t.En).HasColumnName(prefix + "_en").HasMaxLength(maxLength).IsRequired();
        text.Ignore(t => t.IsEmpty);
    }

    private static void Attribute(ComplexPropertyBuilder<FabricAttribute> attribute, string prefix)
    {
        attribute.Property(a => a.Code).HasColumnName(prefix).HasMaxLength(FabricAttribute.MaxCodeLength).IsRequired();
        var label = attribute.ComplexProperty(a => a.Label);
        label.Property(t => t.Ar).HasColumnName(prefix + "_label_ar").HasMaxLength(FabricAttribute.MaxLabelLength).IsRequired();
        label.Property(t => t.En).HasColumnName(prefix + "_label_en").HasMaxLength(FabricAttribute.MaxLabelLength).IsRequired();
        label.Ignore(t => t.IsEmpty);
    }
}

/// <summary>The shop system's view of its fabrics (dbo schema, owned and migrated by the shop system, never by the website).</summary>
internal sealed class SystemFabricConfiguration : IEntityTypeConfiguration<SystemFabric>
{
    public const string ViewSchema = "dbo";
    public const string ViewName = "v_website_fabrics";

    public void Configure(EntityTypeBuilder<SystemFabric> b)
    {
        b.ToView(ViewName, ViewSchema);
        b.HasKey(s => s.Id);
        b.Property(s => s.Id).ValueGeneratedNever();
        b.Ignore(s => s.IsListed);
        b.Ignore(s => s.PricePerMeter);
        b.Ignore(s => s.AvailableMeters);
        b.Ignore(s => s.Category);
    }
}
