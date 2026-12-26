using AlMostafa.Application.Catalog;
using AlMostafa.Application.Common;
using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace AlMostafa.Infrastructure.Persistence.Repositories;

internal sealed class FabricRepository(AppDbContext db) : IFabricRepository
{
    public Task<Fabric?> FindAsync(string id, CancellationToken cancellationToken) =>
        db.Fabrics.Include(f => f.System).FirstOrDefaultAsync(f => f.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Fabric>> FindManyAsync(IReadOnlyCollection<string> ids, CancellationToken cancellationToken) =>
        await db.Fabrics.Include(f => f.System).Where(f => ids.Contains(f.Id)).ToListAsync(cancellationToken);

    public Task<Fabric?> FindBySystemIdAsync(int systemFabricId, CancellationToken cancellationToken) =>
        db.Fabrics.Include(f => f.System).FirstOrDefaultAsync(f => f.SystemFabricId == systemFabricId, cancellationToken);

    public Task<bool> ExistsAsync(string id, CancellationToken cancellationToken) =>
        db.Fabrics.AnyAsync(f => f.Id == id, cancellationToken);

    public void Add(Fabric fabric) => db.Fabrics.Add(fabric);

    public void Remove(Fabric fabric) => db.Fabrics.Remove(fabric);

    public async Task<(IReadOnlyList<Fabric> Items, int TotalCount)> SearchAsync(
        FabricSearchCriteria c, CancellationToken cancellationToken)
    {
        var query = Filter(db.Fabrics.AsNoTracking().Include(f => f.System), c);
        var total = await query.CountAsync(cancellationToken);
        var items = await Sort(query, c.Sort).Skip((c.Page - 1) * c.PageSize).Take(c.PageSize).ToListAsync(cancellationToken);
        return (items, total);
    }

    public async Task<(IReadOnlyList<FabricSummaryDto> Items, int TotalCount)> SearchSummariesAsync(
        FabricSearchCriteria c, CancellationToken cancellationToken)
    {
        var query = Filter(db.Fabrics.AsNoTracking(), c);
        var total = await query.CountAsync(cancellationToken);
        if (total == 0) return ([], 0);
        var rows = await ToSummaryRows(Sort(query, c.Sort).Skip((c.Page - 1) * c.PageSize).Take(c.PageSize)).ToListAsync(cancellationToken);
        return ([.. rows.Select(r => r.ToDto())], total);
    }

    public async Task<IReadOnlyList<FabricSummaryDto>> FindSimilarAsync(Fabric fabric, int limit, CancellationToken cancellationToken)
    {
        var (typeId, material, color, pattern) = (fabric.System?.TypeId, fabric.Material.Code, fabric.Color.Code, fabric.Pattern.Code);
        var query = Listed(db.Fabrics.AsNoTracking())
            .Where(f => f.Id != fabric.Id)
            // Only candidates sharing at least the category (shop fabric type) or the material are worth ranking.
            .Where(f => (typeId != null && f.System!.TypeId == typeId) || f.Material.Code == material)
            .OrderByDescending(f => typeId != null && f.System!.TypeId == typeId)
            .ThenByDescending(f => f.Material.Code == material)
            .ThenByDescending(f => f.Color.Code == color)
            .ThenByDescending(f => f.Pattern.Code == pattern)
            .ThenByDescending(f => f.CreatedAt)
            .Take(limit);
        var rows = await ToSummaryRows(query).ToListAsync(cancellationToken);
        return [.. rows.Select(r => r.ToDto())];
    }

    public async Task<IReadOnlyList<(SystemFabric Fabric, string? LinkedFabricId)>> ListSystemFabricsAsync(string? search, CancellationToken cancellationToken)
    {
        var query = db.SystemFabrics.AsNoTracking().Where(s => !s.IsArchived);
        if (search is { Length: > 0 })
        {
            var pattern = "%" + EscapeLike(search) + "%";
            query = query.Where(s => EF.Functions.Like(s.Name, pattern, "\\") || EF.Functions.Like(s.Sku, pattern, "\\"));
        }
        var rows = await query
            .OrderBy(s => s.Name)
            .Take(500)
            .Select(s => new { Fabric = s, Linked = db.Fabrics.Where(f => f.SystemFabricId == s.Id).Select(f => f.Id).FirstOrDefault() })
            .ToListAsync(cancellationToken);
        return [.. rows.Select(r => (r.Fabric, r.Linked))];
    }

    public Task<SystemFabric?> FindSystemFabricAsync(int id, CancellationToken cancellationToken) =>
        db.SystemFabrics.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id && !s.IsArchived, cancellationToken);

    public async Task<IReadOnlyList<SystemFabric>> ListListedWithoutPresentationAsync(CancellationToken cancellationToken) =>
        await db.SystemFabrics.AsNoTracking()
            .Where(s => s.ShowOnWebsite && !s.IsArchived && !db.Fabrics.Any(f => f.SystemFabricId == s.Id))
            .OrderBy(s => s.Id)
            .Take(200)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<FabricSummaryDto>> FindListedSummariesAsync(
        IReadOnlyCollection<string> ids, CancellationToken cancellationToken)
    {
        if (ids.Count == 0) return [];
        var query = Listed(db.Fabrics.AsNoTracking()).Where(f => ids.Contains(f.Id));
        var rows = await ToSummaryRows(query).ToListAsync(cancellationToken);
        return [.. rows.Select(r => r.ToDto())];
    }

    public async Task<IReadOnlyList<FabricSummaryDto>> ListDefaultSummariesAsync(
        int limit, IReadOnlyCollection<string> excludeIds, CancellationToken cancellationToken)
    {
        if (limit <= 0) return [];
        var query = Listed(db.Fabrics.AsNoTracking());
        if (excludeIds.Count > 0)
            query = query.Where(f => !excludeIds.Contains(f.Id));
        var rows = await ToSummaryRows(query.OrderBy(f => f.CreatedAt).ThenBy(f => f.Id).Take(limit))
            .ToListAsync(cancellationToken);
        return [.. rows.Select(r => r.ToDto())];
    }

    /// <summary>On the website: linked to a shop fabric the owner shows, which is not archived.</summary>
    private static IQueryable<Fabric> Listed(IQueryable<Fabric> query) =>
        query.Where(f => f.SystemFabricId != null && f.System!.ShowOnWebsite && !f.System.IsArchived);

    private static IQueryable<Fabric> Filter(IQueryable<Fabric> query, FabricSearchCriteria c)
    {
        if (!c.IncludeHidden)
            query = Listed(query);
        if (c.Colors.Count > 0)
            query = query.Where(f => c.Colors.Contains(f.Color.Code));
        if (c.Patterns.Count > 0)
            query = query.Where(f => c.Patterns.Contains(f.Pattern.Code));
        if (c.Materials.Count > 0)
            query = query.Where(f => c.Materials.Contains(f.Material.Code));
        if (c.Categories.Count > 0)
        {
            var typeIds = c.Categories
                .Where(code => code.StartsWith(SystemFabric.CategoryPrefix, StringComparison.Ordinal))
                .Select(code => int.TryParse(code.AsSpan(SystemFabric.CategoryPrefix.Length), out var id) ? id : -1)
                .Where(id => id > 0)
                .ToArray();
            var uncategorized = c.Categories.Contains(StockDisplay.Uncategorized.Code);
            query = query.Where(f => (f.System != null && f.System.TypeId != null && typeIds.Contains(f.System.TypeId.Value))
                                     || (uncategorized && (f.System == null || f.System.TypeId == null)));
        }

        if (c.Search is { Length: > 0 } search)
        {
            // The normalised search_text column, plus the shop's name and type for the fabric.
            var pattern = "%" + EscapeLike(search) + "%";
            query = query.Where(f => EF.Functions.Like(f.SearchText, pattern, "\\")
                                     || (f.System != null && (EF.Functions.Like(f.System.Name, pattern, "\\") || EF.Functions.Like(f.System.TypeName!, pattern, "\\"))));
        }

        return query;
    }

    private static IQueryable<Fabric> Sort(IQueryable<Fabric> query, FabricSort sort) =>
        sort switch
        {
            FabricSort.Newest => query.OrderByDescending(f => f.CreatedAt).ThenBy(f => f.Id),
            FabricSort.Name => query.OrderBy(f => f.Name.En).ThenBy(f => f.Name.Ar).ThenBy(f => f.Id),
            // "Price upon inquiry" (no price) sorts last in both directions.
            FabricSort.PriceAsc => query
                .OrderBy(f => (f.WebsitePricePerMeter ?? (f.System != null && f.System.SellPrice != null && f.System.SellPrice > 0 ? f.System.SellPrice.Value / 100m : 0m)) <= 0m)
                .ThenBy(f => f.WebsitePricePerMeter ?? (f.System != null && f.System.SellPrice != null && f.System.SellPrice > 0 ? f.System.SellPrice.Value / 100m : 0m))
                .ThenBy(f => f.Id),
            FabricSort.PriceDesc => query
                .OrderBy(f => (f.WebsitePricePerMeter ?? (f.System != null && f.System.SellPrice != null && f.System.SellPrice > 0 ? f.System.SellPrice.Value / 100m : 0m)) <= 0m)
                .ThenByDescending(f => f.WebsitePricePerMeter ?? (f.System != null && f.System.SellPrice != null && f.System.SellPrice > 0 ? f.System.SellPrice.Value / 100m : 0m))
                .ThenBy(f => f.Id),
            _ => query.OrderBy(f => f.CreatedAt).ThenBy(f => f.Id),
        };

    /// <summary>SQL projection of only the columns a card needs (no descriptions, specifications or search text).</summary>
    private static IQueryable<SummaryRow> ToSummaryRows(IQueryable<Fabric> query) =>
        query.Select(f => new SummaryRow(
            f.Id, f.Name.Ar, f.Name.En, f.WebsitePricePerMeter, f.System!.SellPrice, f.System.AvailableCm, f.System.TypeId, f.System.TypeName,
            f.Color.Code, f.Color.Label.Ar, f.Color.Label.En,
            f.Material.Code, f.Material.Label.Ar, f.Material.Label.En,
            f.Pattern.Code, f.Pattern.Label.Ar, f.Pattern.Label.En,
            EF.Property<List<FabricPhoto>>(f, "_photos"),
            f.HoverPhoto,
            f.HoverSwapEnabled));

    private sealed record SummaryRow(
        string Id, string NameAr, string NameEn, decimal? WebsitePricePerMeter, long? SellPrice, long AvailableCm, int? TypeId, string? TypeName,
        string Color, string ColorAr, string ColorEn, string Material, string MaterialAr, string MaterialEn,
        string Pattern, string PatternAr, string PatternEn,
        List<FabricPhoto> Photos,
        FabricPhoto? HoverPhoto,
        bool HoverSwapEnabled)
    {
        // Cards show the primary photo and transition to HoverPhoto when HoverSwapEnabled is true.
        public FabricSummaryDto ToDto()
        {
            var category = SystemFabric.CategoryOf(TypeId, TypeName);
            var primaryPhoto = Photos.Count > 0 ? new FabricPhotoDto(Photos[0].Src, Photos[0].Alt) : null;
            var hoverPhoto = HoverPhoto is not null ? new FabricPhotoDto(HoverPhoto.Src, HoverPhoto.Alt) : null;
            var pricePerMeter = WebsitePricePerMeter ?? StockDisplay.Egp(SellPrice);
            return new(
                Id, NameAr, NameEn, pricePerMeter, StockDisplay.Status(AvailableCm), StockDisplay.Remaining(AvailableCm),
                Color, new LocalizedTextDto(ColorAr, ColorEn), Material, new LocalizedTextDto(MaterialAr, MaterialEn),
                Pattern, new LocalizedTextDto(PatternAr, PatternEn), category.Code, LocalizedTextDto.From(category.Label),
                [.. Photos.Take(2).Select(p => new FabricPhotoDto(p.Src, p.Alt))],
                primaryPhoto,
                hoverPhoto,
                HoverSwapEnabled);
        }
    }

    public async Task<FabricAttributeSets> GetVisibleAttributesAsync(CancellationToken cancellationToken)
    {
        var visible = Listed(db.Fabrics.AsNoTracking());

        // GROUP BY in the database: one row per distinct value, ordered by first appearance in the catalogue
        // (the original storefront ordering). Never loads the fabrics themselves.
        var colors = await visible.GroupBy(f => f.Color.Code)
            .Select(g => new FacetRow(g.Key, g.Max(f => f.Color.Label.Ar)!, g.Max(f => f.Color.Label.En)!, g.Min(f => f.CreatedAt)))
            .ToListAsync(cancellationToken);
        var patterns = await visible.GroupBy(f => f.Pattern.Code)
            .Select(g => new FacetRow(g.Key, g.Max(f => f.Pattern.Label.Ar)!, g.Max(f => f.Pattern.Label.En)!, g.Min(f => f.CreatedAt)))
            .ToListAsync(cancellationToken);
        var materials = await visible.GroupBy(f => f.Material.Code)
            .Select(g => new FacetRow(g.Key, g.Max(f => f.Material.Label.Ar)!, g.Max(f => f.Material.Label.En)!, g.Min(f => f.CreatedAt)))
            .ToListAsync(cancellationToken);
        var types = await visible.GroupBy(f => new { f.System!.TypeId, f.System.TypeName })
            .Select(g => new { g.Key.TypeId, g.Key.TypeName, FirstSeen = g.Min(f => f.CreatedAt) })
            .ToListAsync(cancellationToken);

        static FabricAttribute[] ToAttributes(List<FacetRow> rows) =>
            [.. rows.OrderBy(r => r.FirstSeen).ThenBy(r => r.Code, StringComparer.Ordinal)
                .Select(r => new FabricAttribute(r.Code, new LocalizedText(r.Ar, r.En)))];

        FabricAttribute[] categories = [.. types.OrderBy(t => t.TypeId is null).ThenBy(t => t.TypeName, StringComparer.Ordinal)
            .Select(t => SystemFabric.CategoryOf(t.TypeId, t.TypeName))];
        return new FabricAttributeSets(ToAttributes(colors), ToAttributes(patterns), ToAttributes(materials), categories);
    }

    private sealed record FacetRow(string Code, string Ar, string En, DateTimeOffset FirstSeen);

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\", StringComparison.Ordinal)
             .Replace("%", "\\%", StringComparison.Ordinal)
             .Replace("_", "\\_", StringComparison.Ordinal);
}
