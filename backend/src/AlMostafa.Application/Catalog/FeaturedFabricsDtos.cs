using AlMostafa.Domain.Catalog;
using FluentValidation;

namespace AlMostafa.Application.Catalog;

/// <summary>Public response for the homepage "The Best Fabrics This Month" 3-fabric showcase.</summary>
public sealed record FeaturedFabricsDto(
    IReadOnlyList<FabricSummaryDto> Items,
    string Source);

/// <summary>Summary of a top-selling fabric within the 10-day auto-bestseller window.</summary>
public sealed record FeaturedFabricBestsellerDto(
    string FabricId,
    string NameAr,
    string NameEn,
    int OrderCount,
    decimal TotalMeters,
    decimal TotalRevenue);

/// <summary>Admin dashboard payload for managing the 3 monthly featured fabrics.</summary>
public sealed record AdminFeaturedFabricsDto(
    IReadOnlyList<string> SavedFabricIds,
    DateTimeOffset? LastManualUpdateAt,
    bool UpdatedThisMonth,
    bool InGracePeriod,
    int GracePeriodDays,
    string ActiveSource,
    IReadOnlyList<FabricSummaryDto> ActiveItems,
    IReadOnlyList<FeaturedFabricBestsellerDto> BestsellerPreview);

/// <summary>Admin request to manually select and order the 3 monthly featured fabrics.</summary>
public sealed record UpdateFeaturedFabricsRequest(IReadOnlyList<string> FabricIds);

public sealed class UpdateFeaturedFabricsRequestValidator : AbstractValidator<UpdateFeaturedFabricsRequest>
{
    public UpdateFeaturedFabricsRequestValidator()
    {
        RuleFor(x => x.FabricIds)
            .NotNull()
            .Must(ids => ids is not null && ids.Count == FeaturedFabricsSettings.SlotCount)
            .WithMessage($"Exactly {FeaturedFabricsSettings.SlotCount} fabrics must be selected.")
            .Must(ids => ids is not null && ids.All(id => !string.IsNullOrWhiteSpace(id)))
            .WithMessage("Each selected fabric must have a valid id.")
            .Must(ids => ids is not null && ids.Select(id => id.Trim()).Distinct(StringComparer.Ordinal).Count() == ids.Count)
            .WithMessage("All selected fabrics must be distinct.");
    }
}
