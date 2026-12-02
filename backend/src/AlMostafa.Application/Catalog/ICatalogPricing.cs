using AlMostafa.Domain.Common;

namespace AlMostafa.Application.Catalog;

/// <summary>
/// Contract the Ordering module uses to price an order. This is the only way Ordering
/// reads Catalog data, keeping the module boundary explicit.
/// </summary>
public interface ICatalogPricing
{
    /// <summary>Returns the current price and availability of each requested fabric that is on the website.</summary>
    Task<IReadOnlyDictionary<string, FabricPriceSnapshot>> GetOrderableFabricsAsync(
        IReadOnlyCollection<string> fabricIds, CancellationToken cancellationToken);
}

/// <summary>Price in EGP per metre (0 = upon inquiry) and metres free to sell, from the shop system.</summary>
public sealed record FabricPriceSnapshot(string FabricId, LocalizedText Name, decimal PricePerMeter, decimal AvailableMeters);
