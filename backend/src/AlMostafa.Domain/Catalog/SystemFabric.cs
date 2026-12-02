using AlMostafa.Domain.Common;

namespace AlMostafa.Domain.Catalog;

/// <summary>
/// A fabric of the shop system, as the website may see it (the system's <c>dbo.v_website_fabrics</c> view in the
/// same database): no cost, no stock value, no supplier. Read-only; the shop system changes it.
/// </summary>
public sealed class SystemFabric
{
    // Required by EF Core.
    private SystemFabric()
    {
        Sku = string.Empty;
        Name = string.Empty;
    }

    public SystemFabric(int id, string sku, string name, int? typeId, string? typeName, long? sellPrice, long availableCm, bool showOnWebsite, bool isArchived)
    {
        Id = id;
        Sku = sku;
        Name = name;
        TypeId = typeId;
        TypeName = typeName;
        SellPrice = sellPrice;
        AvailableCm = availableCm;
        ShowOnWebsite = showOnWebsite;
        IsArchived = isArchived;
    }

    public int Id { get; private set; }
    public string Sku { get; private set; }
    public string Name { get; private set; }
    public int? TypeId { get; private set; }
    public string? TypeName { get; private set; }

    /// <summary>Selling price in piasters per metre; null means "price upon inquiry".</summary>
    public long? SellPrice { get; private set; }

    /// <summary>Centimetres free to sell (stock minus reservations, never below zero).</summary>
    public long AvailableCm { get; private set; }

    public bool ShowOnWebsite { get; private set; }
    public bool IsArchived { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    /// <summary>On the website: the owner chose to show it and it is not archived.</summary>
    public bool IsListed => ShowOnWebsite && !IsArchived;

    public decimal PricePerMeter => StockDisplay.Egp(SellPrice);

    public decimal AvailableMeters => AvailableCm / 100m;

    public const string CategoryPrefix = "type-";

    public FabricAttribute Category => CategoryOf(TypeId, TypeName);

    public static FabricAttribute CategoryOf(int? typeId, string? typeName) => typeId is { } id
        ? new FabricAttribute(CategoryPrefix + id, new LocalizedText(typeName, typeName))
        : StockDisplay.Uncategorized;
}

/// <summary>What customers are told about price and stock (plan §3.7: the 10-metre rule).</summary>
public static class StockDisplay
{
    /// <summary>Below this many metres the exact remaining length is shown; at or above it, only "available".</summary>
    public const decimal ShowRemainingBelowMeters = 10m;

    public const string Available = "available";
    public const string SoldOut = "sold_out";

    public static readonly FabricAttribute Uncategorized = new("other", new LocalizedText("أخرى", "Other"));

    public static decimal Egp(long? piasters) => piasters is > 0 ? piasters.Value / 100m : 0m;

    public static string Status(long availableCm) => availableCm > 0 ? Available : SoldOut;

    /// <summary>The remaining metres to show, or null when there is plenty (or nothing) left.</summary>
    public static decimal? Remaining(long availableCm)
    {
        if (availableCm <= 0) return null;
        var meters = availableCm / 100m;
        return meters < ShowRemainingBelowMeters ? meters : null;
    }
}
