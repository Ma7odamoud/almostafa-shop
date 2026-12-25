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
}
