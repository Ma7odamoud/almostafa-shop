using AlMostafa.API.Common;
using AlMostafa.Application.Catalog;
using AlMostafa.Application.Common;
using AlMostafa.Application.Media;
using AlMostafa.Application.Notifications;
using AlMostafa.Application.Ordering;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace AlMostafa.API.Endpoints;

internal static class AdminEndpoints
{
    public static RouteGroupBuilder MapAdminEndpoints(this RouteGroupBuilder api)
    {
        var admin = api.MapGroup("/admin")
            .RequireAuthorization(ApiConventions.AdminPolicy)
            .AddEndpointFilter<AntiforgeryFilter>()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        MapFabrics(admin.MapGroup("/fabrics").WithTags("Admin: Catalog"));
        MapFeaturedFabrics(admin.MapGroup("/featured-fabrics").WithTags("Admin: Catalog"));
        MapOrders(admin.MapGroup("/orders").WithTags("Admin: Ordering"));
        MapUploads(admin.MapGroup("/uploads").WithTags("Admin: Media"));
        MapNotifications(admin);
        return api;
    }

    private static void MapFeaturedFabrics(RouteGroupBuilder group)
    {
        group.MapGet("/", async Task<Ok<AdminFeaturedFabricsDto>> (FeaturedFabricsService featured, CancellationToken ct) =>
                TypedResults.Ok(await featured.GetAdminAsync(ct)))
            .WithName("AdminGetFeaturedFabrics")
            .WithSummary("Get current monthly featured fabrics configuration, active showcase items, and 10-day bestseller preview.");

        group.MapPut("/", async Task<Ok<AdminFeaturedFabricsDto>> (UpdateFeaturedFabricsRequest request, FeaturedFabricsService featured, CancellationToken ct) =>
                TypedResults.Ok(await featured.SaveAsync(request, ct)))
            .WithName("AdminUpdateFeaturedFabrics")
            .WithSummary("Manually select, order, and save the 3 featured fabrics for the current month.")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status400BadRequest);
    }

    private static void MapFabrics(RouteGroupBuilder group)
    {
        group.MapGet("/", async Task<Ok<PagedResult<AdminFabricDto>>> ([AsParameters] FabricListQuery query, FabricManagementService fabrics, CancellationToken ct) =>
                TypedResults.Ok(await fabrics.ListAsync(query.ToCriteria(), ct)))
            .WithName("AdminListFabrics")
            .WithSummary("List all website fabrics with their shop fabric (price, available metres, listing), including ones not on the website.");

        group.MapGet("/{id}", async Task<Ok<AdminFabricDto>> (string id, FabricManagementService fabrics, CancellationToken ct) =>
                TypedResults.Ok(await fabrics.GetAsync(id, ct)))
            .WithName("AdminGetFabric")
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPut("/{id}/display", async Task<Ok<AdminFabricDto>> (string id, UpdateFabricDisplayRequest request, FabricManagementService fabrics, CancellationToken ct) =>
                TypedResults.Ok(await fabrics.UpdateAsync(id, request, ct)))
            .WithName("AdminUpdateFabricDisplay")
            .WithSummary("Edit what the website owns: photos, display names, description, colour, material, pattern, specifications, and optional website price override.")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPut("/{id}/link", async Task<Ok<AdminFabricDto>> (string id, LinkFabricRequest request, FabricManagementService fabrics, CancellationToken ct) =>
                TypedResults.Ok(await fabrics.LinkAsync(id, request.SystemFabricId, ct)))
            .WithName("AdminLinkFabric")
            .WithSummary("Link a website fabric to a shop fabric (null unlinks it).")
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapDelete("/{id}", async Task<NoContent> (string id, FabricManagementService fabrics, CancellationToken ct) =>
            {
                await fabrics.DeleteAsync(id, ct);
                return TypedResults.NoContent();
            })
            .WithName("AdminDeleteFabric")
            .WithSummary("Delete a website fabric that is not on the website (e.g. an old one with no shop fabric).")
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
    }

    private static void MapNotifications(RouteGroupBuilder admin)
    {
        admin.MapGet("/system-fabrics", async Task<Ok<IReadOnlyList<SystemFabricDto>>> (FabricManagementService fabrics, CancellationToken ct, [FromQuery(Name = "search")] string? search) =>
                TypedResults.Ok(await fabrics.ListSystemFabricsAsync(search, ct)))
            .WithTags("Admin: Catalog")
            .WithName("AdminListSystemFabrics")
            .WithSummary("Shop fabrics (not archived) with the website fabric linked to each, for linking.");

        admin.MapGet("/back-in-stock", async Task<Ok<IReadOnlyList<BackInStockFabricDto>>> (BackInStockService service, CancellationToken ct) =>
                TypedResults.Ok(await service.ListWaitingAsync(ct)))
            .WithTags("Admin: Notifications")
            .WithName("AdminListBackInStock")
            .WithSummary("Customers waiting for each fabric, with a ready WhatsApp link.");

        admin.MapGet("/notification-settings", async Task<Ok<NotificationSettingsDto>> (BackInStockService service, CancellationToken ct) =>
                TypedResults.Ok(await service.GetSettingsAsync(ct)))
            .WithTags("Admin: Notifications")
            .WithName("AdminGetNotificationSettings");

        admin.MapPut("/notification-settings", async Task<Ok<NotificationSettingsDto>> (SetNotificationSettingsRequest request, BackInStockService service, CancellationToken ct) =>
                TypedResults.Ok(await service.SetChannelAsync(request.Channel, ct)))
            .WithTags("Admin: Notifications")
            .WithName("AdminSetNotificationSettings")
            .WithSummary("Send back-in-stock messages by e-mail or WhatsApp.")
            .ProducesProblem(StatusCodes.Status400BadRequest);
    }

    private static void MapOrders(RouteGroupBuilder group)
    {
        group.MapGet("/", async Task<Ok<PagedResult<OrderDto>>> (OrderService orders, CancellationToken ct, [FromQuery(Name = "page")] int? page, [FromQuery(Name = "pageSize")] int? pageSize) =>
                TypedResults.Ok(await orders.ListAsync(page ?? 1, pageSize ?? Paging.DefaultPageSize, ct)))
            .WithName("AdminListOrders")
            .WithSummary("List orders, newest first.");

        group.MapPut("/{id}/status", async Task<Ok<OrderDto>> (string id, UpdateOrderStatusRequest request, OrderService orders, CancellationToken ct) =>
                TypedResults.Ok(await orders.UpdateStatusAsync(id, request, ct)))
            .WithName("AdminUpdateOrderStatus")
            .WithSummary("Update an order's fulfillment status (pending, confirmed, preparing, out_for_delivery, delivered, cancelled).")
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound);
    }

    private static void MapUploads(RouteGroupBuilder group)
    {
        group.MapPost("/", async Task<Created<UploadResultDto>> (IFormFile file, MediaService media, CancellationToken ct) =>
            {
                await using var stream = file.OpenReadStream();
                var result = await media.UploadImageAsync(stream, file.Length, ct);
                return TypedResults.Created(result.Url, result);
            })
            .WithName("AdminUploadImage")
            .WithSummary("Upload a fabric photo (multipart field 'file'). Returns its public URL.")
            // CSRF is enforced by AntiforgeryFilter via the header, uniformly with the JSON endpoints.
            .DisableAntiforgery()
            .ProducesProblem(StatusCodes.Status413PayloadTooLarge)
            .ProducesProblem(StatusCodes.Status415UnsupportedMediaType);
    }
}
