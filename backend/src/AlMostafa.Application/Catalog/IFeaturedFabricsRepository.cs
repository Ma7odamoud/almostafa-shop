using AlMostafa.Domain.Catalog;

namespace AlMostafa.Application.Catalog;

public interface IFeaturedFabricsRepository
{
    Task<FeaturedFabricsSettings?> GetSettingsAsync(CancellationToken cancellationToken);

    void Add(FeaturedFabricsSettings settings);
}
