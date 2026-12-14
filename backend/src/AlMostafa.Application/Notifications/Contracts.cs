using AlMostafa.Domain.Notifications;

namespace AlMostafa.Application.Notifications;

public interface IBackInStockRepository
{
    void Add(BackInStockRequest request);

    Task<BackInStockRequest?> FindWaitingAsync(string fabricId, string phone, CancellationToken cancellationToken);

    Task<BackInStockRequest?> FindByTokenAsync(string token, CancellationToken cancellationToken);

    /// <summary>Waiting requests per website fabric.</summary>
    Task<IReadOnlyDictionary<string, int>> CountWaitingAsync(IReadOnlyCollection<string> fabricIds, CancellationToken cancellationToken);

    /// <summary>Moves the requests of one website fabric to another (when a presentation gives way to an older one).</summary>
    Task MoveAsync(string fromFabricId, string toFabricId, CancellationToken cancellationToken);

    /// <summary>Waiting requests whose fabric is on the website and available again, with the fabric's display name.</summary>
    Task<IReadOnlyList<(BackInStockRequest Request, string FabricNameAr, string FabricNameEn)>> ListReadyAsync(int limit, CancellationToken cancellationToken);

    /// <summary>Everything still waiting, newest first, with the fabric's name and availability (admin).</summary>
    Task<IReadOnlyList<WaitingRow>> ListWaitingAsync(CancellationToken cancellationToken);

    void AddMessage(OutboxMessage message);

    Task<IReadOnlyList<OutboxMessage>> ListDueMessagesAsync(DateTimeOffset now, int limit, CancellationToken cancellationToken);

    Task<NotificationSettings> GetSettingsAsync(CancellationToken cancellationToken);
}

public sealed record WaitingRow(
    Guid Id, string FabricId, string FabricNameAr, string FabricNameEn, decimal AvailableMeters, bool Listed,
    string Phone, string? Email, DateTimeOffset CreatedAt);

/// <summary>Sends one message on one channel. Implementations throw on failure; the outbox retries.</summary>
public interface INotificationSender
{
    NotificationChannel Channel { get; }

    /// <summary>The channel's settings (server, keys) are filled in.</summary>
    bool IsConfigured { get; }

    Task SendAsync(OutboxMessage message, CancellationToken cancellationToken);
}

/// <summary>Where customers open the website (links in messages). Settings section <c>Notifications</c>.</summary>
public sealed class NotificationOptions
{
    public const string SectionName = "Notifications";

    /// <summary>The storefront's public address, e.g. https://almostafa.vercel.app (no trailing slash needed).</summary>
    public string PublicSiteUrl { get; set; } = "http://localhost:3000";

    /// <summary>How often the background worker looks for fabrics back in stock and sends messages.</summary>
    public int IntervalSeconds { get; set; } = 60;

    public SmtpOptions Smtp { get; set; } = new();

    public WhatsAppOptions WhatsApp { get; set; } = new();
}

public sealed class SmtpOptions
{
    public string? Host { get; set; }
    public int Port { get; set; } = 587;
    public bool EnableSsl { get; set; } = true;
    public string? User { get; set; }
    public string? Password { get; set; }

    /// <summary>Sender address; Gmail requires it to be the same as <see cref="User"/>.</summary>
    public string? From { get; set; }

    public string FromName { get; set; } = "المصطفى";
}

/// <summary>WhatsApp Business Platform (Cloud API). Messages use an approved template with two values: name, link.</summary>
public sealed class WhatsAppOptions
{
    public string? AccessToken { get; set; }
    public string? PhoneNumberId { get; set; }
    public string? TemplateName { get; set; }
    public string LanguageCode { get; set; } = "ar";
    public string ApiVersion { get; set; } = "v21.0";
}
