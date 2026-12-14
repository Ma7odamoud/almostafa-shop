using AlMostafa.Application.Notifications;
using AlMostafa.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace AlMostafa.Infrastructure.Persistence.Repositories;

internal sealed class BackInStockRepository(AppDbContext db, TimeProvider clock) : IBackInStockRepository
{
    public void Add(BackInStockRequest request) => db.BackInStockRequests.Add(request);

    public Task<BackInStockRequest?> FindWaitingAsync(string fabricId, string phone, CancellationToken cancellationToken) =>
        db.BackInStockRequests.FirstOrDefaultAsync(r => r.FabricId == fabricId && r.Phone == phone && r.Status == BackInStockStatus.Waiting, cancellationToken);

    public Task<BackInStockRequest?> FindByTokenAsync(string token, CancellationToken cancellationToken) =>
        db.BackInStockRequests.FirstOrDefaultAsync(r => r.Token == token, cancellationToken);

    public async Task<IReadOnlyDictionary<string, int>> CountWaitingAsync(IReadOnlyCollection<string> fabricIds, CancellationToken cancellationToken) =>
        await db.BackInStockRequests.AsNoTracking()
            .Where(r => r.Status == BackInStockStatus.Waiting && fabricIds.Contains(r.FabricId))
            .GroupBy(r => r.FabricId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);

    public async Task MoveAsync(string fromFabricId, string toFabricId, CancellationToken cancellationToken)
    {
        var moving = await db.BackInStockRequests.Where(r => r.FabricId == fromFabricId).ToListAsync(cancellationToken);
        foreach (var r in moving)
            db.Entry(r).Property(x => x.FabricId).CurrentValue = toFabricId;
    }

    public async Task<IReadOnlyList<(BackInStockRequest Request, string FabricNameAr, string FabricNameEn)>> ListReadyAsync(int limit, CancellationToken cancellationToken)
    {
        var rows = await (
                from r in db.BackInStockRequests
                join f in db.Fabrics on r.FabricId equals f.Id
                where r.Status == BackInStockStatus.Waiting
                      && f.SystemFabricId != null && f.System!.ShowOnWebsite && !f.System.IsArchived && f.System.AvailableCm > 0
                orderby r.CreatedAt
                select new { Request = r, f.Name.Ar, f.Name.En })
            .Take(limit)
            .ToListAsync(cancellationToken);
        return [.. rows.Select(x => (x.Request, x.Ar, x.En))];
    }

    public async Task<IReadOnlyList<WaitingRow>> ListWaitingAsync(CancellationToken cancellationToken) =>
        await (
                from r in db.BackInStockRequests.AsNoTracking()
                join f in db.Fabrics.AsNoTracking() on r.FabricId equals f.Id
                where r.Status == BackInStockStatus.Waiting
                orderby r.CreatedAt descending
                select new WaitingRow(
                    r.Id, r.FabricId, f.Name.Ar, f.Name.En,
                    f.System == null ? 0m : f.System.AvailableCm / 100m,
                    f.System != null && f.System.ShowOnWebsite && !f.System.IsArchived,
                    r.Phone, r.Email, r.CreatedAt))
            .Take(2000)
            .ToListAsync(cancellationToken);

    public void AddMessage(OutboxMessage message) => db.Outbox.Add(message);

    public async Task<IReadOnlyList<OutboxMessage>> ListDueMessagesAsync(DateTimeOffset now, int limit, CancellationToken cancellationToken) =>
        await db.Outbox
            .Where(m => m.Status == OutboxStatus.Pending && m.NextAttemptAt <= now)
            .OrderBy(m => m.Id)
            .Take(limit)
            .ToListAsync(cancellationToken);

    public async Task<NotificationSettings> GetSettingsAsync(CancellationToken cancellationToken)
    {
        var settings = await db.NotificationSettings.FirstOrDefaultAsync(s => s.Id == NotificationSettings.SingletonId, cancellationToken);
        if (settings is not null) return settings;
        settings = Domain.Notifications.NotificationSettings.Default(clock.GetUtcNow());
        db.NotificationSettings.Add(settings);
        return settings;
    }
}
