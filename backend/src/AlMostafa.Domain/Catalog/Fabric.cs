using AlMostafa.Domain.Common;

namespace AlMostafa.Domain.Catalog;

/// <summary>
/// How a fabric is presented on the website. Aggregate root of the Catalog module.
/// </summary>
/// <remarks>
/// The shop system owns the fabric itself: its price, the meters free to sell, its type (shown as the category)
/// and whether it is on the website at all. The website reads those live through <see cref="SystemFabric"/> and
/// owns only what customers see around them: photos, display names, description, colour, material, pattern and
/// specifications. The first photo is the card/draped image, the second the mannequin/hover image.
/// </remarks>
public sealed class Fabric
{
    public const int MaxIdLength = 64;
    public const int MaxNameLength = 200;
    public const int MaxDescriptionLength = 4000;
    public const int MaxPhotos = 12;
    public const decimal MaxPricePerMeter = 1_000_000m;

    private List<FabricPhoto> _photos = [];

    // Required by EF Core.
    private Fabric()
    {
        Id = string.Empty;
        Name = LocalizedText.Empty;
        Description = LocalizedText.Empty;
        Color = null!;
        Material = null!;
        Pattern = null!;
        Specifications = FabricSpecifications.None;
        SearchText = string.Empty;
    }

    private Fabric(string id, DateTimeOffset now) : this()
    {
        Id = id;
        CreatedAt = now;
    }

    public string Id { get; private set; }
    public LocalizedText Name { get; private set; }
    public LocalizedText Description { get; private set; }
    public FabricAttribute Color { get; private set; }
    public FabricAttribute Material { get; private set; }
    public FabricAttribute Pattern { get; private set; }
    public FabricSpecifications Specifications { get; private set; }
    public IReadOnlyList<FabricPhoto> Photos => _photos;

    /// <summary>The primary storefront card photo (first item in <see cref="Photos"/>, if any).</summary>
    public FabricPhoto? PrimaryPhoto => _photos.Count > 0 ? _photos[0] : null;

    /// <summary>Optional dedicated hover photo displayed when a customer hovers over the fabric card.</summary>
    public FabricPhoto? HoverPhoto { get; private set; }

    /// <summary>Whether hovering over the storefront fabric card transitions to <see cref="HoverPhoto"/>.</summary>
    public bool HoverSwapEnabled { get; private set; } = true;

    /// <summary>
    /// Optional website-specific selling price in EGP per metre. When set, it overrides the shop system's
    /// synced price on the website and in website orders; when null, the shop system's price is used.
    /// </summary>
    public decimal? WebsitePricePerMeter { get; private set; }

    /// <summary>Effective selling price per metre shown on the website (website override or shop system price).</summary>
    public decimal EffectivePricePerMeter => ResolvePricePerMeter(System);

    /// <summary>Resolves the effective selling price per metre against a given shop system record.</summary>
    public decimal ResolvePricePerMeter(SystemFabric? system) => WebsitePricePerMeter ?? system?.PricePerMeter ?? 0m;

    /// <summary>The shop system's fabric this one presents (null: not linked yet, so not on the website).</summary>
    public int? SystemFabricId { get; private set; }

    /// <summary>The linked system fabric (price, availability, category, listing), read-only.</summary>
    public SystemFabric? System { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }

    /// <summary>Normalised bilingual text used for search (indexed with a trigram index). Derived; never edited directly.</summary>
    public string SearchText { get; private set; }

    public static Fabric Create(string id, FabricDetails details, DateTimeOffset now, int? systemFabricId = null)
    {
        if (string.IsNullOrWhiteSpace(id) || id.Length > MaxIdLength)
            throw new DomainException("invalid_id", $"Fabric id is required and must be at most {MaxIdLength} characters.");

        var fabric = new Fabric(id.Trim(), now) { SystemFabricId = systemFabricId };
        fabric.Update(details, now);
        return fabric;
    }

    public void Update(FabricDetails details, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(details);

        if (details.Name.IsEmpty)
            throw new DomainException("name_required", "Please provide at least a name in English or Arabic.");
        if (details.Photos.Count > MaxPhotos)
            throw new DomainException("too_many_photos", $"A fabric can have at most {MaxPhotos} photos.");
        if (details.WebsitePricePerMeter is < 0m or > MaxPricePerMeter)
            throw new DomainException("invalid_price", $"Website price must be between 0 and {MaxPricePerMeter:N0} EGP.");

        Name = details.Name.EnsureMaxLength(MaxNameLength, "name");
        Description = details.Description.EnsureMaxLength(MaxDescriptionLength, "description");
        Color = details.Color;
        Material = details.Material;
        Pattern = FabricTaxonomy.Pattern(details.PatternCode);
        Specifications = details.Specifications ?? FabricSpecifications.None;
        _photos = [.. details.Photos];
        HoverPhoto = details.HoverPhoto;
        HoverSwapEnabled = details.HoverSwapEnabled;
        WebsitePricePerMeter = details.WebsitePricePerMeter is { } price
            ? Math.Round(price, 2, MidpointRounding.AwayFromZero)
            : null;
        UpdatedAt = now;
        RefreshSearchText();
    }

    /// <summary>Recomputes <see cref="SearchText"/> from the current names, descriptions and labels.</summary>
    public void RefreshSearchText() => SearchText = Catalog.SearchText.Build(
        Name.Ar, Name.En, Description.Ar, Description.En,
        Color.Label.Ar, Color.Label.En, Material.Label.Ar, Material.Label.En,
        Pattern.Label.Ar, Pattern.Label.En,
        Specifications.Composition.Ar, Specifications.Composition.En);

    /// <summary>Links this presentation to a fabric of the shop system (or unlinks it with null).</summary>
    public void LinkTo(int? systemFabricId, DateTimeOffset now)
    {
        if (systemFabricId is <= 0)
            throw new DomainException("invalid_system_fabric", "Unknown shop fabric.");
        SystemFabricId = systemFabricId;
        UpdatedAt = now;
    }
}

/// <summary>All data the website edits. The pattern is referenced by code only.</summary>
public sealed record FabricDetails(
    LocalizedText Name,
    LocalizedText Description,
    FabricAttribute Color,
    FabricAttribute Material,
    string PatternCode,
    IReadOnlyList<FabricPhoto> Photos,
    FabricSpecifications? Specifications = null,
    FabricPhoto? HoverPhoto = null,
    bool HoverSwapEnabled = true,
    decimal? WebsitePricePerMeter = null);
