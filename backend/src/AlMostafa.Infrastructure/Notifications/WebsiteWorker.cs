using AlMostafa.Application.Catalog;
using AlMostafa.Application.Notifications;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AlMostafa.Infrastructure.Notifications;

/// <summary>
/// Background work of the website, every minute: shop fabrics newly put on the website get their website page,
/// customers waiting for a fabric that is back get their one message, and queued messages are sent.
/// On the free hosting plan the site sleeps when nobody visits; the next visit wakes it and the work catches up.
/// </summary>
internal sealed class WebsiteWorker(IServiceScopeFactory scopes, IOptions<NotificationOptions> options, ILogger<WebsiteWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (options.Value.IntervalSeconds <= 0) return; // turned off (tests run the steps themselves)
        var interval = TimeSpan.FromSeconds(options.Value.IntervalSeconds);
        while (!stoppingToken.IsCancellationRequested)
        {
            await RunOnceAsync(scopes, logger, stoppingToken);
            try
            {
                await Task.Delay(interval, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                return;
            }
        }
    }

    public static async Task RunOnceAsync(IServiceScopeFactory scopes, ILogger logger, CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<FabricManagementService>().EnsurePresentationsAsync(cancellationToken);
            var notifications = scope.ServiceProvider.GetRequiredService<BackInStockService>();
            await notifications.QueueReadyAsync(cancellationToken);
            await notifications.SendDueAsync(cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Website background work failed; trying again next round");
        }
    }
}
