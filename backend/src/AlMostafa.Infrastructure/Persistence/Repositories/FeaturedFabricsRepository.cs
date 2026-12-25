using AlMostafa.Application.Catalog;
using AlMostafa.Domain.Catalog;
using Microsoft.EntityFrameworkCore;

namespace AlMostafa.Infrastructure.Persistence.Repositories;

internal sealed class FeaturedFabricsRepository(AppDbContext db) : IFeaturedFabricsRepository
{
    public Task<FeaturedFabricsSettings?> GetSettingsAsync(CancellationToken cancellationToken) =>
        db.FeaturedFabricsSettings.FirstOrDefaultAsync(s => s.Id == FeaturedFabricsSettings.SingletonId, cancellationToken);

    public void Add(FeaturedFabricsSettings settings) => db.FeaturedFabricsSettings.Add(settings);
}
