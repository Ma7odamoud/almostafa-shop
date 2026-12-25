using AlMostafa.Domain.Catalog;

namespace AlMostafa.Application.Catalog;

public interface IFabricRepository
{
    /// <summary>A website fabric with its linked shop fabric (if any).</summary>
    Task<Fabric?> FindAsync(string id, CancellationToken cancellationToken);

    Task<IReadOnlyList<Fabric>> FindManyAsync(IReadOnlyCollection<string> ids, CancellationToken cancellationToken);

    /// <summary>The website fabric presenting this shop fabric, if any.</summary>
    Task<Fabric?> FindBySystemIdAsync(int systemFabricId, CancellationToken cancellationToken);

    /// <summary>Full fabrics with their shop fabric (admin).</summary>
    Task<(IReadOnlyList<Fabric> Items, int TotalCount)> SearchAsync(FabricSearchCriteria criteria, CancellationToken cancellationToken);

    /// <summary>Card-sized projections of listed fabrics, selected in SQL (storefront listings, search, suggestions).</summary>
    Task<(IReadOnlyList<FabricSummaryDto> Items, int TotalCount)> SearchSummariesAsync(FabricSearchCriteria criteria, CancellationToken cancellationToken);

    /// <summary>
    /// Listed fabrics most like <paramref name="fabric"/>: same category (shop fabric type) first, then same material,
    /// colour and pattern, newest first. One indexed query; never loads the catalogue.
    /// </summary>
    Task<IReadOnlyList<FabricSummaryDto>> FindSimilarAsync(Fabric fabric, int limit, CancellationToken cancellationToken);

    /// <summary>Distinct colour / pattern / material / category values among listed fabrics.</summary>
    Task<FabricAttributeSets> GetVisibleAttributesAsync(CancellationToken cancellationToken);

    Task<bool> ExistsAsync(string id, CancellationToken cancellationToken);

    /// <summary>Shop fabrics (not archived), with the website fabric linked to each, for linking in the admin.</summary>
    Task<IReadOnlyList<(SystemFabric Fabric, string? LinkedFabricId)>> ListSystemFabricsAsync(string? search, CancellationToken cancellationToken);

    Task<SystemFabric?> FindSystemFabricAsync(int id, CancellationToken cancellationToken);

    /// <summary>Shop fabrics the owner put on the website that have no website fabric yet.</summary>
    Task<IReadOnlyList<SystemFabric>> ListListedWithoutPresentationAsync(CancellationToken cancellationToken);

    /// <summary>Card-sized summaries for listed fabrics matching the given ids.</summary>
    Task<IReadOnlyList<FabricSummaryDto>> FindListedSummariesAsync(IReadOnlyCollection<string> ids, CancellationToken cancellationToken);

    /// <summary>First N listed fabrics (default order), excluding any ids already chosen.</summary>
    Task<IReadOnlyList<FabricSummaryDto>> ListDefaultSummariesAsync(int limit, IReadOnlyCollection<string> excludeIds, CancellationToken cancellationToken);

    void Add(Fabric fabric);

    void Remove(Fabric fabric);
}

public sealed record FabricAttributeSets(
    IReadOnlyList<FabricAttribute> Colors,
    IReadOnlyList<FabricAttribute> Patterns,
    IReadOnlyList<FabricAttribute> Materials,
    IReadOnlyList<FabricAttribute> Categories);
