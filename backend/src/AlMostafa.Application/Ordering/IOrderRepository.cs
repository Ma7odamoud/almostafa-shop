using AlMostafa.Domain.Ordering;

namespace AlMostafa.Application.Ordering;

public interface IOrderRepository
{
    void Add(Order order);

    Task<Order?> FindAsync(string id, CancellationToken cancellationToken);

    Task<Order?> FindByIdempotencyKeyAsync(string key, CancellationToken cancellationToken);

    /// <summary>True when the exception means another request already stored an order with the same idempotency key.</summary>
    bool IsDuplicateIdempotencyKey(Exception exception);

    /// <summary>Orders, newest first.</summary>
    Task<(IReadOnlyList<Order> Items, int TotalCount)> ListAsync(int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>Top-selling currently listed fabrics across non-cancelled orders in the given window.</summary>
    Task<IReadOnlyList<FabricSalesRank>> GetTopSellingFabricsAsync(
        DateTimeOffset fromInclusive,
        DateTimeOffset toInclusive,
        int limit,
        CancellationToken cancellationToken);
}

public sealed record FabricSalesRank(string FabricId, int OrderCount, decimal TotalMeters, decimal TotalRevenue);
