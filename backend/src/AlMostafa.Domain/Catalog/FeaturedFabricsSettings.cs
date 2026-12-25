using AlMostafa.Domain.Common;

namespace AlMostafa.Domain.Catalog;

/// <summary>
/// Singleton configuration for "The Best Fabrics This Month" homepage showcase.
/// Stores the admin's manually selected 3 fabrics (in display order) and when they were last updated.
/// </summary>
public sealed class FeaturedFabricsSettings
{
    public const int SingletonId = 1;
    public const int SlotCount = 3;
    public const int GracePeriodDays = 10;

    // Required by EF Core.
    private FeaturedFabricsSettings() { }

    public int Id { get; private set; } = SingletonId;
    public string? Slot1FabricId { get; private set; }
    public string? Slot2FabricId { get; private set; }
    public string? Slot3FabricId { get; private set; }

    /// <summary>UTC timestamp of the last manual save by an admin (null if never saved manually).</summary>
    public DateTimeOffset? LastManualUpdateAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public IReadOnlyList<string> SavedFabricIds
    {
        get
        {
            var list = new List<string>(SlotCount);
            if (!string.IsNullOrWhiteSpace(Slot1FabricId)) list.Add(Slot1FabricId);
            if (!string.IsNullOrWhiteSpace(Slot2FabricId)) list.Add(Slot2FabricId);
            if (!string.IsNullOrWhiteSpace(Slot3FabricId)) list.Add(Slot3FabricId);
            return list;
        }
    }

    public static FeaturedFabricsSettings Default(DateTimeOffset now) => new() { UpdatedAt = now };

    public void SetManualSelection(IReadOnlyList<string> fabricIds, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(fabricIds);

        var normalized = fabricIds
            .Select(id => (id ?? string.Empty).Trim())
            .Where(id => id.Length > 0)
            .Distinct(StringComparer.Ordinal)
            .ToList();

        if (normalized.Count != SlotCount)
            throw new DomainException(
                "invalid_featured_fabrics",
                $"Exactly {SlotCount} distinct fabrics must be selected.");

        foreach (var id in normalized)
        {
            if (id.Length > Fabric.MaxIdLength)
                throw new DomainException("invalid_id", $"Fabric id must be at most {Fabric.MaxIdLength} characters.");
        }

        Slot1FabricId = normalized[0];
        Slot2FabricId = normalized[1];
        Slot3FabricId = normalized[2];
        LastManualUpdateAt = now;
        UpdatedAt = now;
    }

    /// <summary>True when an admin manually saved featured fabrics during the same calendar month as <paramref name="now"/>.</summary>
    public bool WasUpdatedInMonth(DateTimeOffset now) =>
        LastManualUpdateAt is { } updated
        && updated.UtcDateTime.Year == now.UtcDateTime.Year
        && updated.UtcDateTime.Month == now.UtcDateTime.Month;

    /// <summary>
    /// True once the first <see cref="GracePeriodDays"/> days of the current month have passed
    /// without an admin manually saving featured fabrics in the current month.
    /// </summary>
    public bool ShouldUseAutoBestsellers(DateTimeOffset now) =>
        !WasUpdatedInMonth(now) && now.UtcDateTime.Day > GracePeriodDays;
}
