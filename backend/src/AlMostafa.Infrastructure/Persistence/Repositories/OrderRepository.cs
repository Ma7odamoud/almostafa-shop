using AlMostafa.Application.Ordering;
using AlMostafa.Domain.Ordering;
using AlMostafa.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;

namespace AlMostafa.Infrastructure.Persistence.Repositories;

internal sealed class OrderRepository(AppDbContext db) : IOrderRepository
{
    public void Add(Order order) => db.Orders.Add(order);

    public Task<Order?> FindAsync(string id, CancellationToken cancellationToken) =>
        db.Orders.FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

    public Task<Order?> FindByIdempotencyKeyAsync(string key, CancellationToken cancellationToken) =>
        db.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.IdempotencyKey == key, cancellationToken);

    public bool IsDuplicateIdempotencyKey(Exception exception) =>
        // 2601 = duplicate key in a unique index, 2627 = unique constraint violation; the message names the index.
        exception is DbUpdateException { InnerException: SqlException { Number: 2601 or 2627 } sql }
        && sql.Message.Contains(OrderConfiguration.IdempotencyIndex, StringComparison.Ordinal);

    public async Task<(IReadOnlyList<Order> Items, int TotalCount)> ListAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        var total = await db.Orders.CountAsync(cancellationToken);
        var items = await db.Orders.AsNoTracking()
            .OrderByDescending(o => o.CreatedAt).ThenBy(o => o.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
        return (items, total);
    }

    public async Task<IReadOnlyList<FabricSalesRank>> GetTopSellingFabricsAsync(
        DateTimeOffset fromInclusive,
        DateTimeOffset toInclusive,
        int limit,
        CancellationToken cancellationToken)
    {
        if (limit <= 0) return [];

        var listedIds = db.Fabrics.AsNoTracking()
            .Where(f => f.SystemFabricId != null && f.System!.ShowOnWebsite && !f.System.IsArchived)
            .Select(f => f.Id);

        var rows = await db.Orders.AsNoTracking()
            .Where(o => o.Status != OrderStatus.Cancelled && o.CreatedAt >= fromInclusive && o.CreatedAt <= toInclusive)
            .SelectMany(o => o.Items)
            .Where(i => listedIds.Contains(i.FabricId))
            .GroupBy(i => i.FabricId)
            .Select(g => new
            {
                FabricId = g.Key,
                OrderCount = g.Count(),
                TotalMeters = g.Sum(x => x.Meters),
                TotalRevenue = g.Sum(x => x.Meters * x.PricePerMeter),
            })
            .OrderByDescending(x => x.OrderCount)
            .ThenByDescending(x => x.TotalMeters)
            .ThenByDescending(x => x.TotalRevenue)
            .ThenBy(x => x.FabricId)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return [.. rows.Select(r => new FabricSalesRank(r.FabricId, r.OrderCount, r.TotalMeters, r.TotalRevenue))];
    }
}
