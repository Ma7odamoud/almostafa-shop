using AlMostafa.API.Common;
using AlMostafa.Application.Notifications;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace AlMostafa.API.Endpoints;

internal static class NotificationEndpoints
{
    public static RouteGroupBuilder MapNotificationEndpoints(this RouteGroupBuilder api)
    {
        api.MapPost("/fabrics/{id}/notify-me", async Task<Ok<NotifyMeResultDto>> (string id, NotifyMeRequest request, BackInStockService service, CancellationToken ct) =>
                TypedResults.Ok(await service.RequestAsync(id, request, ct)))
            .WithTags("Notifications")
            .WithName("NotifyMeWhenBack")
            .WithSummary("Ask for one message when a sold-out fabric is available again (Egyptian mobile; e-mail required while messages go by e-mail).")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .RequireRateLimiting(ApiConventions.OrdersRateLimit);

        api.MapPost("/notify/unsubscribe", async Task<Ok<UnsubscribeResultDto>> ([FromQuery(Name = "token")] string? token, BackInStockService service, CancellationToken ct) =>
                TypedResults.Ok(await service.UnsubscribeAsync(token, ct)))
            .WithTags("Notifications")
            .WithName("UnsubscribeBackInStock")
            .WithSummary("Cancel a back-in-stock request with the token from the message link.")
            .ProducesProblem(StatusCodes.Status404NotFound)
            .RequireRateLimiting(ApiConventions.OrdersRateLimit);

        return api;
    }
}
