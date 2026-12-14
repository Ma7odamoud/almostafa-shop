using System.Globalization;
using System.Text.Json;
using AlMostafa.Application.Catalog;
using AlMostafa.Application.Common;
using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;
using AlMostafa.Domain.Notifications;
using AlMostafa.Domain.Ordering;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AlMostafa.Application.Notifications;

public sealed record NotifyMeRequest(string? Phone, string? Email, bool Consent);

public sealed record NotifyMeResultDto(string Channel, bool AlreadyWaiting);

public sealed record UnsubscribeResultDto(string FabricNameAr, string FabricNameEn);

public sealed record NotificationSettingsDto(string Channel, bool EmailConfigured, bool WhatsAppConfigured);

public sealed record SetNotificationSettingsRequest(string? Channel);

public sealed record WaitingCustomerDto(Guid Id, string Phone, string? Email, DateTimeOffset CreatedAt, string WhatsAppLink);

public sealed record BackInStockFabricDto(string FabricId, string NameAr, string NameEn, decimal AvailableMeters, bool Listed, IReadOnlyList<WaitingCustomerDto> Customers);

/// <summary>"Tell me when it is back" (plan §3.7).</summary>
public sealed class BackInStockService(
    CatalogService catalog,
    IBackInStockRepository repository,
    IEnumerable<INotificationSender> senders,
    IUnitOfWork unitOfWork,
    IOptions<NotificationOptions> options,
    TimeProvider clock,
    ILogger<BackInStockService> logger)
{
    public const string ChannelEmail = "email";
    public const string ChannelWhatsApp = "whatsapp";

    /// <summary>
    /// A customer asks to be told when a sold-out fabric is back. One waiting request per phone and fabric;
    /// asking again is harmless. The e-mail is required while messages go by e-mail.
    /// </summary>
    public async Task<NotifyMeResultDto> RequestAsync(string fabricId, NotifyMeRequest request, CancellationToken cancellationToken)
    {
        var fabric = await catalog.FindListedAsync(fabricId, cancellationToken);
        if (fabric.System!.AvailableCm > 0)
            throw new DomainException("in_stock", "This fabric is available now: you can order it.");

        var channel = await EffectiveChannelAsync(cancellationToken);
        var phone = EgyptianMobile.Normalize(request.Phone);
        if (await repository.FindWaitingAsync(fabric.Id, phone, cancellationToken) is { } existing)
        {
            existing.AddEmail(request.Email);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new NotifyMeResultDto(Name(channel), AlreadyWaiting: true);
        }

        var created = BackInStockRequest.Create(fabric.Id, phone, request.Email, request.Consent, emailRequired: channel == NotificationChannel.Email, clock.GetUtcNow());
        repository.Add(created);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Back-in-stock request for {FabricId}", fabric.Id);
        return new NotifyMeResultDto(Name(channel), AlreadyWaiting: false);
    }

    public async Task<UnsubscribeResultDto> UnsubscribeAsync(string? token, CancellationToken cancellationToken)
    {
        var request = string.IsNullOrWhiteSpace(token) || token.Length > 100
            ? null
            : await repository.FindByTokenAsync(token.Trim(), cancellationToken);
        if (request is null)
            throw new NotFoundException("Notification", token ?? string.Empty);
        request.Cancel(clock.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken);
        var fabric = await catalog.FindAnyAsync(request.FabricId, cancellationToken);
        return new UnsubscribeResultDto(fabric?.Name.Ar ?? string.Empty, fabric?.Name.En ?? string.Empty);
    }

    public async Task<IReadOnlyList<BackInStockFabricDto>> ListWaitingAsync(CancellationToken cancellationToken)
    {
        var rows = await repository.ListWaitingAsync(cancellationToken);
        return [.. rows.GroupBy(r => r.FabricId).Select(g =>
        {
            var first = g.First();
            return new BackInStockFabricDto(first.FabricId, first.FabricNameAr, first.FabricNameEn, first.AvailableMeters, first.Listed,
                [.. g.OrderBy(r => r.CreatedAt).Select(r => new WaitingCustomerDto(r.Id, r.Phone, r.Email, r.CreatedAt, WhatsAppLink(r.Phone, first.FabricNameAr, first.FabricId)))]);
        })];
    }

    public async Task<NotificationSettingsDto> GetSettingsAsync(CancellationToken cancellationToken)
    {
        var settings = await repository.GetSettingsAsync(cancellationToken);
        return new NotificationSettingsDto(Name(settings.Channel), Configured(NotificationChannel.Email), Configured(NotificationChannel.WhatsApp));
    }

    public async Task<NotificationSettingsDto> SetChannelAsync(string? channel, CancellationToken cancellationToken)
    {
        var parsed = channel?.Trim().ToLowerInvariant() switch
        {
            ChannelEmail => NotificationChannel.Email,
            ChannelWhatsApp => NotificationChannel.WhatsApp,
            _ => throw new DomainException("invalid_channel", "Channel must be email or whatsapp."),
        };
        if (parsed == NotificationChannel.WhatsApp && !Configured(NotificationChannel.WhatsApp))
            throw new DomainException("whatsapp_not_configured", "WhatsApp is not set up on the server yet (Notifications:WhatsApp settings).");
        var settings = await repository.GetSettingsAsync(cancellationToken);
        settings.SetChannel(parsed, clock.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Back-in-stock channel set to {Channel}", parsed);
        return await GetSettingsAsync(cancellationToken);
    }

    /// <summary>
    /// Turns every waiting request whose fabric is available again into one queued message and closes it.
    /// A request that cannot be reached on the current channel (WhatsApp off and no e-mail) keeps waiting; the
    /// admin list shows it with a WhatsApp link.
    /// </summary>
    public async Task<int> QueueReadyAsync(CancellationToken cancellationToken)
    {
        var ready = await repository.ListReadyAsync(200, cancellationToken);
        if (ready.Count == 0) return 0;
        var channel = await EffectiveChannelAsync(cancellationToken);
        var now = clock.GetUtcNow();
        var queued = 0;
        foreach (var (request, nameAr, nameEn) in ready)
        {
            var name = nameAr.Length > 0 ? nameAr : nameEn;
            var link = FabricUrl(request.FabricId);
            var unsubscribe = $"{SiteUrl}/notify/unsubscribe?token={request.Token}";
            OutboxMessage? message = channel == NotificationChannel.WhatsApp
                ? OutboxMessage.Create(NotificationChannel.WhatsApp, request.Phone, string.Empty, WhatsAppText(name, link),
                    JsonSerializer.Serialize(new[] { name, link }), request.Id, now)
                : request.Email is { } email
                    ? OutboxMessage.Create(NotificationChannel.Email, email, $"القماش «{name}» رجع تاني — المصطفى", EmailText(name, link, unsubscribe), null, request.Id, now)
                    : null;
            if (message is null) continue;
            repository.AddMessage(message);
            request.MarkNotified(now);
            queued++;
        }
        await unitOfWork.SaveChangesAsync(cancellationToken);
        if (queued > 0) logger.LogInformation("Queued {Count} back-in-stock messages", queued);
        return queued;
    }

    /// <summary>Sends the queued messages that are due, recording each result.</summary>
    public async Task<int> SendDueAsync(CancellationToken cancellationToken)
    {
        var due = await repository.ListDueMessagesAsync(clock.GetUtcNow(), 50, cancellationToken);
        var sent = 0;
        foreach (var message in due)
        {
            var sender = senders.FirstOrDefault(s => s.Channel == message.Channel && s.IsConfigured);
            try
            {
                if (sender is null)
                    throw new InvalidOperationException($"{message.Channel} is not set up on the server.");
                await sender.SendAsync(message, cancellationToken);
                message.MarkSent(clock.GetUtcNow());
                sent++;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning("Sending message {MessageId} by {Channel} failed: {Error}", message.Id, message.Channel, ex.Message);
                message.MarkFailed(ex.Message, clock.GetUtcNow());
            }
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        return sent;
    }

    private string SiteUrl => options.Value.PublicSiteUrl.TrimEnd('/');

    private string FabricUrl(string fabricId) => $"{SiteUrl}/fabrics/{Uri.EscapeDataString(fabricId)}";

    private bool Configured(NotificationChannel channel) => senders.Any(s => s.Channel == channel && s.IsConfigured);

    /// <summary>The chosen channel, falling back to e-mail while WhatsApp is not set up.</summary>
    private async Task<NotificationChannel> EffectiveChannelAsync(CancellationToken cancellationToken)
    {
        var chosen = (await repository.GetSettingsAsync(cancellationToken)).Channel;
        return chosen == NotificationChannel.WhatsApp && !Configured(NotificationChannel.WhatsApp) ? NotificationChannel.Email : chosen;
    }

    private static string Name(NotificationChannel c) => c == NotificationChannel.WhatsApp ? ChannelWhatsApp : ChannelEmail;

    private string WhatsAppLink(string phone, string fabricName, string fabricId)
    {
        var text = WhatsAppText(fabricName, FabricUrl(fabricId));
        return $"https://wa.me/{phone.TrimStart('+')}?text={Uri.EscapeDataString(text)}";
    }

    private static string WhatsAppText(string name, string link) =>
        string.Create(CultureInfo.InvariantCulture, $"أهلاً، القماش «{name}» اللي طلبت نبلغك بيه رجع متوفر في المصطفى. تقدر تشوفه وتطلبه من هنا: {link}");

    private static string EmailText(string name, string link, string unsubscribe) => string.Join('\n',
        "أهلاً،",
        "",
        $"القماش «{name}» اللي طلبت نبلغك بيه رجع متوفر في المصطفى.",
        "تقدر تشوفه وتطلبه من هنا:",
        link,
        "",
        "دي رسالة واحدة بس، ومش هنبعتلك تاني عن القماش ده.",
        $"لو مش عايز الرسالة دي خالص: {unsubscribe}",
        "",
        "Hello, the fabric you asked about is available again at Al-Mostafa:",
        link);
}
