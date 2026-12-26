using AlMostafa.Application.Common;
using AlMostafa.Domain.Catalog;

namespace AlMostafa.Application.Catalog;

/// <summary>
/// A fabric as customers see it. Price, availability and category come live from the shop system.
/// <para><c>Availability</c> is <c>available</c> or <c>sold_out</c>. <c>RemainingMeters</c> is set only when fewer than
/// 10 metres are left (the exact stock is never published). <c>PricePerMeter</c> 0 means "price upon inquiry".</para>
/// </summary>
public sealed record FabricDto(
    string Id,
    string NameAr,
    string NameEn,
    string DescriptionAr,
    string DescriptionEn,
    decimal PricePerMeter,
    string Availability,
    decimal? RemainingMeters,
    string Color,
    LocalizedTextDto ColorLabel,
    string Material,
    LocalizedTextDto MaterialLabel,
    string Pattern,
    LocalizedTextDto PatternLabel,
    string Category,
    LocalizedTextDto CategoryLabel,
    IReadOnlyList<FabricPhotoDto> Photos,
    DateTimeOffset UpdatedAt,
    string CompositionAr,
    string CompositionEn,
    decimal? WidthCm,
    int? WeightGsm,
    string? Season,
    LocalizedTextDto? SeasonLabel,
    string CareAr,
    string CareEn,
    FabricPhotoDto? PrimaryPhoto = null,
    FabricPhotoDto? HoverPhoto = null,
    bool HoverSwapEnabled = true)
{
    public static FabricDto From(Fabric f, SystemFabric s) => new(
        f.Id,
        f.Name.Ar,
        f.Name.En,
        f.Description.Ar,
        f.Description.En,
        f.ResolvePricePerMeter(s),
        StockDisplay.Status(s.AvailableCm),
        StockDisplay.Remaining(s.AvailableCm),
        f.Color.Code,
        LocalizedTextDto.From(f.Color.Label),
        f.Material.Code,
        LocalizedTextDto.From(f.Material.Label),
        f.Pattern.Code,
        LocalizedTextDto.From(f.Pattern.Label),
        s.Category.Code,
        LocalizedTextDto.From(s.Category.Label),
        [.. f.Photos.Select(p => new FabricPhotoDto(p.Src, p.Alt))],
        f.UpdatedAt,
        f.Specifications.Composition.Ar,
        f.Specifications.Composition.En,
        f.Specifications.WidthCm,
        f.Specifications.WeightGsm,
        f.Specifications.Season,
        f.Specifications.Season is { } season ? LocalizedTextDto.From(FabricTaxonomy.Season(season).Label) : null,
        f.Specifications.Care.Ar,
        f.Specifications.Care.En,
        f.PrimaryPhoto is { } primary ? new FabricPhotoDto(primary.Src, primary.Alt) : null,
        f.HoverPhoto is { } hover ? new FabricPhotoDto(hover.Src, hover.Alt) : null,
        f.HoverSwapEnabled);
}

public sealed record FabricPhotoDto(string Src, string Alt);

/// <summary>
/// What a fabric card needs — and nothing more (no descriptions or specifications), keeping listing
/// responses small. Returned by listings, search, suggestions and "similar fabrics".
/// </summary>
public sealed record FabricSummaryDto(
    string Id,
    string NameAr,
    string NameEn,
    decimal PricePerMeter,
    string Availability,
    decimal? RemainingMeters,
    string Color,
    LocalizedTextDto ColorLabel,
    string Material,
    LocalizedTextDto MaterialLabel,
    string Pattern,
    LocalizedTextDto PatternLabel,
    string Category,
    LocalizedTextDto CategoryLabel,
    IReadOnlyList<FabricPhotoDto> Photos,
    FabricPhotoDto? PrimaryPhoto = null,
    FabricPhotoDto? HoverPhoto = null,
    bool HoverSwapEnabled = true);

/// <summary>A selectable filter value with its bilingual label.</summary>
public sealed record FacetOptionDto(string Value, string LabelAr, string LabelEn);

/// <summary>Distinct filter values present in the visible catalogue.</summary>
public sealed record FabricFacetsDto(
    IReadOnlyList<FacetOptionDto> Colors,
    IReadOnlyList<FacetOptionDto> Patterns,
    IReadOnlyList<FacetOptionDto> Materials,
    IReadOnlyList<FacetOptionDto> Categories);

/// <summary>The shop system's side of a fabric, read-only in the website admin.</summary>
public sealed record SystemFabricDto(
    int Id,
    string Sku,
    string Name,
    string? TypeName,
    decimal PricePerMeter,
    decimal AvailableMeters,
    bool ShowOnWebsite,
    bool IsArchived,
    bool Listed,
    string? LinkedFabricId)
{
    public static SystemFabricDto From(SystemFabric s, string? linkedFabricId) => new(
        s.Id, s.Sku, s.Name, s.TypeName, s.PricePerMeter, s.AvailableMeters, s.ShowOnWebsite, s.IsArchived, s.IsListed, linkedFabricId);
}

/// <summary>A fabric in the website admin: what the website edits, plus the shop system's data read-only.</summary>
public sealed record AdminFabricDto(
    string Id,
    string NameAr,
    string NameEn,
    string DescriptionAr,
    string DescriptionEn,
    string Color,
    LocalizedTextDto ColorLabel,
    string Material,
    LocalizedTextDto MaterialLabel,
    string Pattern,
    LocalizedTextDto PatternLabel,
    IReadOnlyList<FabricPhotoDto> Photos,
    DateTimeOffset UpdatedAt,
    string CompositionAr,
    string CompositionEn,
    decimal? WidthCm,
    int? WeightGsm,
    string? Season,
    string CareAr,
    string CareEn,
    SystemFabricDto? System,
    bool Listed,
    int WaitingForStock,
    FabricPhotoDto? PrimaryPhoto = null,
    FabricPhotoDto? HoverPhoto = null,
    bool HoverSwapEnabled = true,
    decimal? WebsitePricePerMeter = null,
    decimal EffectivePricePerMeter = 0m)
{
    public static AdminFabricDto From(Fabric f, SystemFabric? s, int waiting) => new(
        f.Id,
        f.Name.Ar,
        f.Name.En,
        f.Description.Ar,
        f.Description.En,
        f.Color.Code,
        LocalizedTextDto.From(f.Color.Label),
        f.Material.Code,
        LocalizedTextDto.From(f.Material.Label),
        f.Pattern.Code,
        LocalizedTextDto.From(f.Pattern.Label),
        [.. f.Photos.Select(p => new FabricPhotoDto(p.Src, p.Alt))],
        f.UpdatedAt,
        f.Specifications.Composition.Ar,
        f.Specifications.Composition.En,
        f.Specifications.WidthCm,
        f.Specifications.WeightGsm,
        f.Specifications.Season,
        f.Specifications.Care.Ar,
        f.Specifications.Care.En,
        s is null ? null : SystemFabricDto.From(s, f.Id),
        s?.IsListed ?? false,
        waiting,
        f.PrimaryPhoto is { } primary ? new FabricPhotoDto(primary.Src, primary.Alt) : null,
        f.HoverPhoto is { } hover ? new FabricPhotoDto(hover.Src, hover.Alt) : null,
        f.HoverSwapEnabled,
        f.WebsitePricePerMeter,
        f.ResolvePricePerMeter(s));
}

/// <summary>
/// Body of the admin update request: what the website owns (display details, photos, and optional website price
/// override). Stock, category and whether the fabric is on the website are set in the shop system.
/// The pattern is sent as a code; its label is server-owned.
/// </summary>
public sealed record UpdateFabricDisplayRequest(
    string? NameAr,
    string? NameEn,
    string? DescriptionAr,
    string? DescriptionEn,
    string? Color,
    LocalizedTextDto? ColorLabel,
    string? Material,
    LocalizedTextDto? MaterialLabel,
    string? Pattern,
    IReadOnlyList<FabricPhotoDto>? Photos,
    string? CompositionAr = null,
    string? CompositionEn = null,
    decimal? WidthCm = null,
    int? WeightGsm = null,
    string? Season = null,
    string? CareAr = null,
    string? CareEn = null,
    FabricPhotoDto? PrimaryPhoto = null,
    FabricPhotoDto? HoverPhoto = null,
    bool? HoverSwapEnabled = null,
    decimal? WebsitePricePerMeter = null);

/// <summary>Links a website fabric to a shop fabric (null unlinks it).</summary>
public sealed record LinkFabricRequest(int? SystemFabricId);
