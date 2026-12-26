using AlMostafa.Application.Common;
using AlMostafa.Application.Notifications;
using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;
using FluentValidation;
using Microsoft.Extensions.Logging;

namespace AlMostafa.Application.Catalog;

/// <summary>
/// Admin catalogue management. The website edits only how a fabric is presented; the shop system decides price,
/// stock, category and whether it is on the website.
/// </summary>
public sealed class FabricManagementService(
    IFabricRepository fabrics,
    IBackInStockRepository waiting,
    IUnitOfWork unitOfWork,
    ICatalogCache catalogCache,
    IValidator<UpdateFabricDisplayRequest> validator,
    TimeProvider clock,
    ILogger<FabricManagementService> logger)
{
    /// <summary>Prefix of website fabrics made automatically for shop fabrics put on the website.</summary>
    public const string AutoIdPrefix = "sys-";

    public async Task<PagedResult<AdminFabricDto>> ListAsync(FabricSearchCriteria criteria, CancellationToken cancellationToken)
    {
        await EnsurePresentationsAsync(cancellationToken);
        var normalized = CatalogService.Normalize(criteria) with { IncludeHidden = true };
        var (items, total) = await fabrics.SearchAsync(normalized, cancellationToken);
        var counts = await waiting.CountWaitingAsync([.. items.Select(f => f.Id)], cancellationToken);
        return new PagedResult<AdminFabricDto>(
            [.. items.Select(f => AdminFabricDto.From(f, f.System, counts.GetValueOrDefault(f.Id)))], normalized.Page, normalized.PageSize, total);
    }

    public async Task<AdminFabricDto> GetAsync(string id, CancellationToken cancellationToken) =>
        await ToDtoAsync(await LoadAsync(id, cancellationToken), cancellationToken);

    public async Task<AdminFabricDto> UpdateAsync(string id, UpdateFabricDisplayRequest request, CancellationToken cancellationToken)
    {
        await validator.EnsureValidAsync(request, cancellationToken);

        var fabric = await LoadAsync(id, cancellationToken);
        fabric.Update(ToDetails(request), clock.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await catalogCache.InvalidateAsync(cancellationToken);

        logger.LogInformation("Fabric {FabricId} updated", fabric.Id);
        return await ToDtoAsync(fabric, cancellationToken);
    }

    /// <summary>
    /// Links a website fabric (e.g. one from the old website) to a shop fabric, once. A presentation made
    /// automatically for that shop fabric, still without photos, gives way to it.
    /// </summary>
    public async Task<AdminFabricDto> LinkAsync(string id, int? systemFabricId, CancellationToken cancellationToken)
    {
        var fabric = await LoadAsync(id, cancellationToken);
        if (systemFabricId is { } sid && fabric.SystemFabricId != sid)
        {
            if (await fabrics.FindSystemFabricAsync(sid, cancellationToken) is null)
                throw new DomainException("invalid_system_fabric", "This shop fabric does not exist or is archived.");
            if (await fabrics.FindBySystemIdAsync(sid, cancellationToken) is { } other)
            {
                if (!other.Id.StartsWith(AutoIdPrefix, StringComparison.Ordinal) || other.Photos.Count > 0)
                    throw new DomainException("already_linked", $"This shop fabric is already linked to the website fabric {other.Id}.");
                await waiting.MoveAsync(other.Id, fabric.Id, cancellationToken);
                fabrics.Remove(other);
                await unitOfWork.SaveChangesAsync(cancellationToken);
            }
        }
        fabric.LinkTo(systemFabricId, clock.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await catalogCache.InvalidateAsync(cancellationToken);
        logger.LogInformation("Fabric {FabricId} linked to shop fabric {SystemFabricId}", fabric.Id, systemFabricId);
        return await ToDtoAsync(await LoadAsync(id, cancellationToken), cancellationToken);
    }

    public async Task<IReadOnlyList<SystemFabricDto>> ListSystemFabricsAsync(string? search, CancellationToken cancellationToken) =>
        [.. (await fabrics.ListSystemFabricsAsync(search?.Trim(), cancellationToken)).Select(x => SystemFabricDto.From(x.Fabric, x.LinkedFabricId))];

    public async Task DeleteAsync(string id, CancellationToken cancellationToken)
    {
        var fabric = await LoadAsync(id, cancellationToken);
        if (fabric.System is { IsListed: true })
            throw new DomainException("fabric_listed", "This fabric is on the website. Hide it from the shop system first.");
        fabrics.Remove(fabric);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await catalogCache.InvalidateAsync(cancellationToken);

        // Orders keep their own name/price snapshot, so past orders are unaffected.
        logger.LogInformation("Fabric {FabricId} deleted", id);
    }

    /// <summary>
    /// Every shop fabric the owner put on the website gets a website fabric (named like in the shop, no photos yet),
    /// so it appears at once. Idempotent; run in the background and before admin listings.
    /// </summary>
    public async Task<int> EnsurePresentationsAsync(CancellationToken cancellationToken)
    {
        var missing = await fabrics.ListListedWithoutPresentationAsync(cancellationToken);
        if (missing.Count == 0) return 0;
        var now = clock.GetUtcNow();
        foreach (var s in missing)
        {
            var details = new FabricDetails(
                new LocalizedText(s.Name, s.Name),
                LocalizedText.Empty,
                new FabricAttribute("unspecified", new LocalizedText("غير محدد", "Unspecified")),
                new FabricAttribute("unspecified", new LocalizedText("غير محدد", "Unspecified")),
                "other",
                []);
            fabrics.Add(Fabric.Create(AutoIdPrefix + s.Id, details, now, s.Id));
        }
        try
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex) when (ex.GetType().Name == "DbUpdateException")
        {
            // Another instance made them at the same moment: nothing to do.
            logger.LogDebug(ex, "Presentations were created concurrently");
            return 0;
        }
        await catalogCache.InvalidateAsync(cancellationToken);
        logger.LogInformation("Added {Count} shop fabrics to the website", missing.Count);
        return missing.Count;
    }

    private async Task<AdminFabricDto> ToDtoAsync(Fabric f, CancellationToken cancellationToken)
    {
        var counts = await waiting.CountWaitingAsync([f.Id], cancellationToken);
        return AdminFabricDto.From(f, f.System, counts.GetValueOrDefault(f.Id));
    }

    private async Task<Fabric> LoadAsync(string id, CancellationToken cancellationToken) =>
        await fabrics.FindAsync(id, cancellationToken) ?? throw new NotFoundException("Fabric", id);

    private static FabricDetails ToDetails(UpdateFabricDisplayRequest r)
    {
        var photos = (r.Photos ?? []).Select(p => new FabricPhoto(p.Src, p.Alt)).ToList();
        if (r.PrimaryPhoto is { } primary)
        {
            var primaryPhoto = new FabricPhoto(primary.Src, primary.Alt);
            if (photos.Count == 0 || !string.Equals(photos[0].Src, primaryPhoto.Src, StringComparison.Ordinal))
                photos.Insert(0, primaryPhoto);
            else
                photos[0] = primaryPhoto;
        }

        var hoverPhoto = r.HoverPhoto is { } hover ? new FabricPhoto(hover.Src, hover.Alt) : null;

        return new FabricDetails(
            new LocalizedText(r.NameAr, r.NameEn),
            new LocalizedText(r.DescriptionAr, r.DescriptionEn),
            new FabricAttribute(r.Color, (r.ColorLabel ?? new LocalizedTextDto("", "")).ToDomain()),
            new FabricAttribute(r.Material, (r.MaterialLabel ?? new LocalizedTextDto("", "")).ToDomain()),
            r.Pattern ?? string.Empty,
            photos,
            new FabricSpecifications(
                new LocalizedText(r.CompositionAr, r.CompositionEn),
                r.WidthCm,
                r.WeightGsm,
                r.Season,
                new LocalizedText(r.CareAr, r.CareEn)),
            hoverPhoto,
            r.HoverSwapEnabled ?? true,
            r.WebsitePricePerMeter);
    }
}
