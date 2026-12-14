using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Notifications;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AlMostafa.Infrastructure.Persistence.Configurations;

internal sealed class BackInStockRequestConfiguration : IEntityTypeConfiguration<BackInStockRequest>
{
    public void Configure(EntityTypeBuilder<BackInStockRequest> b)
    {
        b.ToTable("back_in_stock_requests");
        b.HasKey(r => r.Id);
        b.Property(r => r.Id).ValueGeneratedNever();
        b.Property(r => r.FabricId).HasMaxLength(Fabric.MaxIdLength).IsRequired();
        b.Property(r => r.Phone).HasMaxLength(20).IsRequired();
        b.Property(r => r.Email).HasMaxLength(BackInStockRequest.MaxEmailLength);
        b.Property(r => r.Token).HasMaxLength(64).IsRequired();
        b.Property(r => r.Status).HasConversion<string>().HasMaxLength(16);
        b.HasIndex(r => r.Token).IsUnique();
        // One waiting request per customer and fabric.
        b.HasIndex(r => new { r.FabricId, r.Phone }).IsUnique().HasFilter("status = 'Waiting'");
        b.HasIndex(r => new { r.Status, r.FabricId });
    }
}

internal sealed class OutboxMessageConfiguration : IEntityTypeConfiguration<OutboxMessage>
{
    public void Configure(EntityTypeBuilder<OutboxMessage> b)
    {
        b.ToTable("notifications_outbox");
        b.HasKey(m => m.Id);
        b.Property(m => m.Channel).HasConversion<string>().HasMaxLength(16);
        b.Property(m => m.Status).HasConversion<string>().HasMaxLength(16);
        b.Property(m => m.Recipient).HasMaxLength(BackInStockRequest.MaxEmailLength).IsRequired();
        b.Property(m => m.Subject).HasMaxLength(300).IsRequired();
        b.Property(m => m.Body).HasMaxLength(4000).IsRequired();
        b.Property(m => m.TemplateParameters).HasMaxLength(2000);
        b.Property(m => m.LastError).HasMaxLength(1000);
        b.HasIndex(m => new { m.Status, m.NextAttemptAt });
    }
}

internal sealed class NotificationSettingsConfiguration : IEntityTypeConfiguration<NotificationSettings>
{
    public void Configure(EntityTypeBuilder<NotificationSettings> b)
    {
        b.ToTable("notification_settings");
        b.HasKey(s => s.Id);
        b.Property(s => s.Id).ValueGeneratedNever();
        b.Property(s => s.Channel).HasConversion<string>().HasMaxLength(16);
    }
}
