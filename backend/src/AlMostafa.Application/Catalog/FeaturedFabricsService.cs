using AlMostafa.Application.Common;
using AlMostafa.Application.Ordering;
using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;
using FluentValidation;

namespace AlMostafa.Application.Catalog;

/// <summary>
/// Resolves and persists the 3 monthly featured fabrics for the homepage showcase,
/// applying the 10-day auto-bestseller fallback when an admin has not updated them in the current month.
/// </summary>
public sealed class FeaturedFabricsService(
    IFeaturedFabricsRepository featuredRepository,
    IFabricRepository fabrics,
    IOrderRepository orders,
    IUnitOfWork uow,
    ICatalogCache cache,
    IValidator<UpdateFeaturedFabricsRequest> validator,
    TimeProvider clock)
{
    public const string SourceManual = "manual";
    public const string SourceAutoBestsellers = "auto_bestsellers";
    public const string SourceAutoBestsellersMerged = "auto_bestsellers_merged";
    public const string SourceSavedFallback = "saved_fallback";
    public const string SourceCatalogDefault = "catalog_default";

    public async Task<FeaturedFabricsDto> GetPublicAsync(CancellationToken cancellationToken)
    {
        var resolved = await ResolveAsync(includeBestsellerPreview: false, cancellationToken);
        return new FeaturedFabricsDto(resolved.ActiveItems, resolved.ActiveSource);
    }

    public async Task<AdminFeaturedFabricsDto> GetAdminAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var resolved = await ResolveAsync(includeBestsellerPreview: true, cancellationToken);
        var updatedThisMonth = resolved.Settings?.WasUpdatedInMonth(now) ?? false;
        var inGracePeriod = now.UtcDateTime.Day <= FeaturedFabricsSettings.GracePeriodDays;

        return new AdminFeaturedFabricsDto(
            resolved.Settings?.SavedFabricIds ?? [],
            resolved.Settings?.LastManualUpdateAt,
            updatedThisMonth,
            inGracePeriod,
            FeaturedFabricsSettings.GracePeriodDays,
            resolved.ActiveSource,
            resolved.ActiveItems,
            resolved.BestsellerPreview);
    }

    public async Task<AdminFeaturedFabricsDto> SaveAsync(UpdateFeaturedFabricsRequest request, CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);

        var ids = request.FabricIds.Select(id => id.Trim()).ToList();
        var listed = await fabrics.FindListedSummariesAsync(ids, cancellationToken);
        var listedIds = listed.Select(f => f.Id).ToHashSet(StringComparer.Ordinal);
        var missing = ids.Where(id => !listedIds.Contains(id)).ToList();

        if (missing.Count > 0)
            throw new DomainException(
                "fabric_not_listed",
                $"Selected fabrics must exist and be listed on the website: {string.Join(", ", missing)}.");

        var now = clock.GetUtcNow();
        var settings = await featuredRepository.GetSettingsAsync(cancellationToken);
        if (settings is null)
        {
            settings = FeaturedFabricsSettings.Default(now);
            featuredRepository.Add(settings);
        }

        settings.SetManualSelection(ids, now);
        await uow.SaveChangesAsync(cancellationToken);
        await cache.InvalidateAsync(cancellationToken);

        return await GetAdminAsync(cancellationToken);
    }

    private async Task<ResolvedFeatured> ResolveAsync(bool includeBestsellerPreview, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var settings = await featuredRepository.GetSettingsAsync(cancellationToken);
        var savedIds = settings?.SavedFabricIds ?? [];
        var shouldUseAuto = settings is null
            ? now.UtcDateTime.Day > FeaturedFabricsSettings.GracePeriodDays
            : settings.ShouldUseAutoBestsellers(now);

        var savedSummaries = await LoadOrderedSummariesAsync(savedIds, cancellationToken);

        IReadOnlyList<FabricSalesRank> salesRanks = [];
        IReadOnlyList<FabricSummaryDto> bestsellerSummaries = [];

        if (shouldUseAuto || includeBestsellerPreview)
        {
            var windowStart = now.AddDays(-FeaturedFabricsSettings.GracePeriodDays);
            salesRanks = await orders.GetTopSellingFabricsAsync(
                windowStart,
                now,
                FeaturedFabricsSettings.SlotCount,
                cancellationToken);

            if (salesRanks.Count > 0)
            {
                bestsellerSummaries = await LoadOrderedSummariesAsync(
                    [.. salesRanks.Select(s => s.FabricId)],
                    cancellationToken);
            }
        }

        var result = new List<FabricSummaryDto>(FeaturedFabricsSettings.SlotCount);
        var seen = new HashSet<string>(StringComparer.Ordinal);
        string source;

        void AppendUnique(IEnumerable<FabricSummaryDto> candidates)
        {
            foreach (var item in candidates)
            {
                if (result.Count >= FeaturedFabricsSettings.SlotCount) break;
                if (seen.Add(item.Id)) result.Add(item);
            }
        }

        if (shouldUseAuto)
        {
            AppendUnique(bestsellerSummaries);
            var bestsellersUsed = result.Count;

            if (result.Count < FeaturedFabricsSettings.SlotCount)
                AppendUnique(savedSummaries);

            source = bestsellersUsed >= FeaturedFabricsSettings.SlotCount
                ? SourceAutoBestsellers
                : bestsellersUsed > 0
                    ? SourceAutoBestsellersMerged
                    : savedSummaries.Count > 0
                        ? SourceSavedFallback
                        : SourceCatalogDefault;
        }
        else
        {
            AppendUnique(savedSummaries);
            source = savedSummaries.Count > 0 ? SourceManual : SourceCatalogDefault;
        }

        // Only pad from default listed fabrics when fewer than 3 items exist (e.g., fresh database before first admin save).
        if (result.Count < FeaturedFabricsSettings.SlotCount)
        {
            var defaults = await fabrics.ListDefaultSummariesAsync(
                FeaturedFabricsSettings.SlotCount - result.Count,
                seen,
                cancellationToken);
            AppendUnique(defaults);
        }

        var summaryById = bestsellerSummaries.ToDictionary(f => f.Id, StringComparer.Ordinal);
        IReadOnlyList<FeaturedFabricBestsellerDto> preview = includeBestsellerPreview
            ? [.. salesRanks
                .Where(r => summaryById.ContainsKey(r.FabricId))
                .Select(r =>
                {
                    var f = summaryById[r.FabricId];
                    return new FeaturedFabricBestsellerDto(r.FabricId, f.NameAr, f.NameEn, r.OrderCount, r.TotalMeters, r.TotalRevenue);
                })]
            : [];

        return new ResolvedFeatured(settings, result, source, preview);
    }

    private async Task<IReadOnlyList<FabricSummaryDto>> LoadOrderedSummariesAsync(
        IReadOnlyList<string> ids,
        CancellationToken cancellationToken)
    {
        if (ids.Count == 0) return [];
        var found = await fabrics.FindListedSummariesAsync(ids, cancellationToken);
        var map = found.ToDictionary(f => f.Id, StringComparer.Ordinal);
        var ordered = new List<FabricSummaryDto>(ids.Count);
        foreach (var id in ids)
        {
            if (map.TryGetValue(id, out var dto))
                ordered.Add(dto);
        }
        return ordered;
    }

    private sealed record ResolvedFeatured(
        FeaturedFabricsSettings? Settings,
        IReadOnlyList<FabricSummaryDto> ActiveItems,
        string ActiveSource,
        IReadOnlyList<FeaturedFabricBestsellerDto> BestsellerPreview);
}
