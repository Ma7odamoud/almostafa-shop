using AlMostafa.Application.Common;
using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;

namespace AlMostafa.Application.Catalog;

/// <summary>Storefront (read-only) catalogue use cases. Only fabrics the owner put on the website are visible.</summary>
public sealed class CatalogService(IFabricRepository fabrics) : ICatalogPricing
{
    public const int MaxSimilar = 12;

    public async Task<PagedResult<FabricSummaryDto>> SearchAsync(FabricSearchCriteria criteria, CancellationToken cancellationToken)
    {
        var normalized = Normalize(criteria) with { IncludeHidden = false };
        var (items, total) = await fabrics.SearchSummariesAsync(normalized, cancellationToken);
        return new PagedResult<FabricSummaryDto>(items, normalized.Page, normalized.PageSize, total);
    }

    public async Task<IReadOnlyList<FabricSummaryDto>> GetSimilarAsync(string id, int limit, CancellationToken cancellationToken)
    {
        var fabric = await FindListedAsync(id, cancellationToken);
        return await fabrics.FindSimilarAsync(fabric, Math.Clamp(limit, 1, MaxSimilar), cancellationToken);
    }

    public async Task<FabricDto> GetAsync(string id, CancellationToken cancellationToken)
    {
        var fabric = await FindListedAsync(id, cancellationToken);
        return FabricDto.From(fabric, fabric.System!);
    }

    /// <summary>A fabric customers can see; anything else is indistinguishable from a missing one.</summary>
    internal async Task<Fabric> FindListedAsync(string id, CancellationToken cancellationToken)
    {
        var fabric = await fabrics.FindAsync(id, cancellationToken);
        if (fabric?.System is not { IsListed: true })
            throw new NotFoundException("Fabric", id);
        return fabric;
    }

    /// <summary>Any website fabric (listed or not), e.g. to name it in an unsubscribe page.</summary>
    internal Task<Fabric?> FindAnyAsync(string id, CancellationToken cancellationToken) => fabrics.FindAsync(id, cancellationToken);

    public async Task<FabricFacetsDto> GetFacetsAsync(CancellationToken cancellationToken)
    {
        var sets = await fabrics.GetVisibleAttributesAsync(cancellationToken);
        return new FabricFacetsDto(
            ToOptions(sets.Colors),
            ToOptions(sets.Patterns),
            ToOptions(sets.Materials),
            ToOptions(sets.Categories));
    }

    async Task<IReadOnlyDictionary<string, FabricPriceSnapshot>> ICatalogPricing.GetOrderableFabricsAsync(
        IReadOnlyCollection<string> fabricIds, CancellationToken cancellationToken)
    {
        var found = await fabrics.FindManyAsync(fabricIds, cancellationToken);
        return found
            .Where(f => f.System is { IsListed: true })
            .ToDictionary(f => f.Id, f => new FabricPriceSnapshot(f.Id, f.Name, f.ResolvePricePerMeter(f.System), f.System!.AvailableMeters));
    }

    internal static FabricSearchCriteria Normalize(FabricSearchCriteria c) => c with
    {
        Search = SearchText.Normalize(c.Search) is { Length: > 0 } q ? q[..Math.Min(q.Length, 100)] : null,
        Colors = NormalizeCodes(c.Colors),
        Patterns = NormalizeCodes(c.Patterns),
        Materials = NormalizeCodes(c.Materials),
        Categories = NormalizeCodes(c.Categories),
        Page = Math.Max(1, c.Page),
        PageSize = Math.Clamp(c.PageSize, 1, Paging.MaxPageSize),
    };

    private static string[] NormalizeCodes(IReadOnlyList<string> codes) =>
        [.. codes.Select(c => c.Trim().ToLowerInvariant()).Where(c => c.Length is > 0 and <= FabricAttribute.MaxCodeLength).Distinct().Take(50)];

    private static FacetOptionDto[] ToOptions(IEnumerable<FabricAttribute> attributes) =>
        [.. attributes.Select(a => new FacetOptionDto(a.Code, a.Label.Ar, a.Label.En))];
}
