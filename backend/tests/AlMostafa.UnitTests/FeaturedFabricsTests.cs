using AlMostafa.Application.Catalog;
using AlMostafa.Application.Common;
using AlMostafa.Application.Ordering;
using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;
using AlMostafa.Domain.Ordering;
using FluentValidation;

namespace AlMostafa.UnitTests;

public class FeaturedFabricsTests
{
    [Fact]
    public async Task Manual_selection_in_current_month_takes_priority_even_after_day_10()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 20, 12, 0, 0, TimeSpan.Zero));
        var settings = FeaturedFabricsSettings.Default(clock.GetUtcNow());
        settings.SetManualSelection(["f-1", "f-2", "f-3"], new DateTimeOffset(2026, 12, 12, 9, 0, 0, TimeSpan.Zero));

        var sut = BuildService(
            clock,
            settings,
            fabrics: [Summary("f-1"), Summary("f-2"), Summary("f-3"), Summary("f-4"), Summary("f-5"), Summary("f-6")],
            bestsellers: [Rank("f-4", 10), Rank("f-5", 8), Rank("f-6", 5)]);

        var result = await sut.GetPublicAsync(CancellationToken.None);

        Assert.Equal(FeaturedFabricsService.SourceManual, result.Source);
        Assert.Equal(["f-1", "f-2", "f-3"], result.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task Within_first_10_days_of_month_keeps_previous_manual_selection()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 10, 23, 0, 0, TimeSpan.Zero));
        var settings = FeaturedFabricsSettings.Default(clock.GetUtcNow());
        settings.SetManualSelection(["f-1", "f-2", "f-3"], new DateTimeOffset(2026, 11, 5, 10, 0, 0, TimeSpan.Zero));

        var sut = BuildService(
            clock,
            settings,
            fabrics: [Summary("f-1"), Summary("f-2"), Summary("f-3"), Summary("f-4"), Summary("f-5"), Summary("f-6")],
            bestsellers: [Rank("f-4", 10), Rank("f-5", 8), Rank("f-6", 5)]);

        var result = await sut.GetPublicAsync(CancellationToken.None);

        Assert.Equal(FeaturedFabricsService.SourceManual, result.Source);
        Assert.Equal(["f-1", "f-2", "f-3"], result.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task After_day_10_without_manual_update_uses_top_3_bestsellers()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 11, 8, 0, 0, TimeSpan.Zero));
        var settings = FeaturedFabricsSettings.Default(clock.GetUtcNow());
        settings.SetManualSelection(["f-1", "f-2", "f-3"], new DateTimeOffset(2026, 11, 15, 10, 0, 0, TimeSpan.Zero));

        var sut = BuildService(
            clock,
            settings,
            fabrics: [Summary("f-1"), Summary("f-2"), Summary("f-3"), Summary("f-4"), Summary("f-5"), Summary("f-6")],
            bestsellers: [Rank("f-6", 7), Rank("f-4", 5), Rank("f-5", 3)]);

        var result = await sut.GetPublicAsync(CancellationToken.None);

        Assert.Equal(FeaturedFabricsService.SourceAutoBestsellers, result.Source);
        Assert.Equal(["f-6", "f-4", "f-5"], result.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task After_day_10_with_partial_sales_merges_bestsellers_with_saved_admin_fabrics()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 14, 10, 0, 0, TimeSpan.Zero));
        var settings = FeaturedFabricsSettings.Default(clock.GetUtcNow());
        settings.SetManualSelection(["f-1", "f-2", "f-3"], new DateTimeOffset(2026, 11, 3, 10, 0, 0, TimeSpan.Zero));

        var sut = BuildService(
            clock,
            settings,
            fabrics: [Summary("f-1"), Summary("f-2"), Summary("f-3"), Summary("f-4")],
            bestsellers: [Rank("f-4", 4)]);

        var result = await sut.GetPublicAsync(CancellationToken.None);

        Assert.Equal(FeaturedFabricsService.SourceAutoBestsellersMerged, result.Source);
        Assert.Equal(["f-4", "f-1", "f-2"], result.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task After_day_10_with_partial_sales_overlapping_saved_selection_avoids_duplicates()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 14, 10, 0, 0, TimeSpan.Zero));
        var settings = FeaturedFabricsSettings.Default(clock.GetUtcNow());
        settings.SetManualSelection(["f-1", "f-2", "f-3"], new DateTimeOffset(2026, 11, 3, 10, 0, 0, TimeSpan.Zero));

        var sut = BuildService(
            clock,
            settings,
            fabrics: [Summary("f-1"), Summary("f-2"), Summary("f-3")],
            bestsellers: [Rank("f-2", 6)]);

        var result = await sut.GetPublicAsync(CancellationToken.None);

        Assert.Equal(FeaturedFabricsService.SourceAutoBestsellersMerged, result.Source);
        Assert.Equal(["f-2", "f-1", "f-3"], result.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task After_day_10_with_no_sales_preserves_saved_admin_selection()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 18, 10, 0, 0, TimeSpan.Zero));
        var settings = FeaturedFabricsSettings.Default(clock.GetUtcNow());
        settings.SetManualSelection(["f-1", "f-2", "f-3"], new DateTimeOffset(2026, 11, 3, 10, 0, 0, TimeSpan.Zero));

        var sut = BuildService(
            clock,
            settings,
            fabrics: [Summary("f-1"), Summary("f-2"), Summary("f-3"), Summary("f-4")],
            bestsellers: []);

        var result = await sut.GetPublicAsync(CancellationToken.None);

        Assert.Equal(FeaturedFabricsService.SourceSavedFallback, result.Source);
        Assert.Equal(["f-1", "f-2", "f-3"], result.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task Saving_manual_selection_immediately_overrides_auto_bestsellers_and_invalidates_cache()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 15, 10, 0, 0, TimeSpan.Zero));
        var featuredRepo = new FakeFeaturedFabricsRepository(null);
        var cache = new FakeCatalogCache();
        var uow = new FakeUnitOfWork();

        var sut = new FeaturedFabricsService(
            featuredRepo,
            new FakeFabricRepository([Summary("f-1"), Summary("f-2"), Summary("f-3"), Summary("f-4")]),
            new FakeOrderRepository([Rank("f-4", 9)]),
            uow,
            cache,
            new UpdateFeaturedFabricsRequestValidator(),
            clock);

        var saved = await sut.SaveAsync(new UpdateFeaturedFabricsRequest(["f-3", "f-1", "f-2"]), CancellationToken.None);

        Assert.Equal(1, uow.SaveCount);
        Assert.Equal(1, cache.Invalidations);
        Assert.True(saved.UpdatedThisMonth);
        Assert.Equal(FeaturedFabricsService.SourceManual, saved.ActiveSource);
        Assert.Equal(["f-3", "f-1", "f-2"], saved.ActiveItems.Select(x => x.Id));
    }

    [Fact]
    public async Task Saving_duplicate_or_unlisted_fabrics_is_rejected()
    {
        var clock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 5, 10, 0, 0, TimeSpan.Zero));
        var sut = BuildService(clock, null, [Summary("f-1"), Summary("f-2"), Summary("f-3")], []);

        await Assert.ThrowsAsync<ValidationException>(() =>
            sut.SaveAsync(new UpdateFeaturedFabricsRequest(["f-1", "f-1", "f-2"]), CancellationToken.None));

        await Assert.ThrowsAsync<DomainException>(() =>
            sut.SaveAsync(new UpdateFeaturedFabricsRequest(["f-1", "f-2", "missing"]), CancellationToken.None));
    }

    private static FeaturedFabricsService BuildService(
        TimeProvider clock,
        FeaturedFabricsSettings? settings,
        IReadOnlyList<FabricSummaryDto> fabrics,
        IReadOnlyList<FabricSalesRank> bestsellers) =>
        new(
            new FakeFeaturedFabricsRepository(settings),
            new FakeFabricRepository(fabrics),
            new FakeOrderRepository(bestsellers),
            new FakeUnitOfWork(),
            new FakeCatalogCache(),
            new UpdateFeaturedFabricsRequestValidator(),
            clock);

    private static FabricSummaryDto Summary(string id) => new(
        id, $"قماش {id}", $"Fabric {id}", 1200m, "available", null,
        "navy", new LocalizedTextDto("كحلي", "Navy"),
        "wool", new LocalizedTextDto("صوف", "Wool"),
        "plain", new LocalizedTextDto("سادة", "Plain"),
        "suit", new LocalizedTextDto("بدل", "Suiting"),
        [new FabricPhotoDto("/uploads/sample.webp", id)]);

    private static FabricSalesRank Rank(string id, int orders) => new(id, orders, orders * 3.5m, orders * 3.5m * 1200m);

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    private sealed class FakeFeaturedFabricsRepository(FeaturedFabricsSettings? current) : IFeaturedFabricsRepository
    {
        private FeaturedFabricsSettings? _settings = current;
        public Task<FeaturedFabricsSettings?> GetSettingsAsync(CancellationToken cancellationToken) => Task.FromResult(_settings);
        public void Add(FeaturedFabricsSettings settings) => _settings = settings;
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public int SaveCount { get; private set; }
        public Task SaveChangesAsync(CancellationToken cancellationToken = default) { SaveCount++; return Task.CompletedTask; }
    }

    private sealed class FakeCatalogCache : ICatalogCache
    {
        public int Invalidations { get; private set; }
        public Task InvalidateAsync(CancellationToken cancellationToken = default) { Invalidations++; return Task.CompletedTask; }
    }

    private sealed class FakeOrderRepository(IReadOnlyList<FabricSalesRank> ranks) : IOrderRepository
    {
        public void Add(Order order) => throw new NotImplementedException();
        public Task<Order?> FindAsync(string id, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<Order?> FindByIdempotencyKeyAsync(string key, CancellationToken cancellationToken) => throw new NotImplementedException();
        public bool IsDuplicateIdempotencyKey(Exception exception) => false;
        public Task<(IReadOnlyList<Order> Items, int TotalCount)> ListAsync(int page, int pageSize, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<IReadOnlyList<FabricSalesRank>> GetTopSellingFabricsAsync(DateTimeOffset fromInclusive, DateTimeOffset toInclusive, int limit, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<FabricSalesRank>>([.. ranks.Take(limit)]);
    }

    private sealed class FakeFabricRepository(IReadOnlyList<FabricSummaryDto> listed) : IFabricRepository
    {
        public Task<IReadOnlyList<FabricSummaryDto>> FindListedSummariesAsync(IReadOnlyCollection<string> ids, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<FabricSummaryDto>>([.. listed.Where(f => ids.Contains(f.Id))]);

        public Task<IReadOnlyList<FabricSummaryDto>> ListDefaultSummariesAsync(int limit, IReadOnlyCollection<string> excludeIds, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<FabricSummaryDto>>([.. listed.Where(f => !excludeIds.Contains(f.Id)).Take(limit)]);

        public Task<Fabric?> FindAsync(string id, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<IReadOnlyList<Fabric>> FindManyAsync(IReadOnlyCollection<string> ids, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<Fabric?> FindBySystemIdAsync(int systemFabricId, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<(IReadOnlyList<Fabric> Items, int TotalCount)> SearchAsync(FabricSearchCriteria criteria, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<(IReadOnlyList<FabricSummaryDto> Items, int TotalCount)> SearchSummariesAsync(FabricSearchCriteria criteria, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<IReadOnlyList<FabricSummaryDto>> FindSimilarAsync(Fabric fabric, int limit, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<FabricAttributeSets> GetVisibleAttributesAsync(CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<bool> ExistsAsync(string id, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<IReadOnlyList<(SystemFabric Fabric, string? LinkedFabricId)>> ListSystemFabricsAsync(string? search, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<SystemFabric?> FindSystemFabricAsync(int id, CancellationToken cancellationToken) => throw new NotImplementedException();
        public Task<IReadOnlyList<SystemFabric>> ListListedWithoutPresentationAsync(CancellationToken cancellationToken) => throw new NotImplementedException();
        public void Add(Fabric fabric) => throw new NotImplementedException();
        public void Remove(Fabric fabric) => throw new NotImplementedException();
    }
}
