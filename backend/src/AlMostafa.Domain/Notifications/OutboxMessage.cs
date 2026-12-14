namespace AlMostafa.Domain.Notifications;

public enum NotificationChannel
{
    Email = 0,
    WhatsApp = 1,
}

public enum OutboxStatus
{
    Pending = 0,
    Sent = 1,
    Failed = 2,
}

/// <summary>A message waiting to be sent (e-mail or WhatsApp), retried a few times, with its result kept.</summary>
public sealed class OutboxMessage
{
    public const int MaxAttempts = 5;

    // Required by EF Core.
    private OutboxMessage()
    {
        Recipient = string.Empty;
        Subject = string.Empty;
        Body = string.Empty;
    }

    public long Id { get; private set; }
    public NotificationChannel Channel { get; private set; }
    public string Recipient { get; private set; }
    public string Subject { get; private set; }
    public string Body { get; private set; }

    /// <summary>Values for an approved WhatsApp template (fabric name, link), as JSON.</summary>
    public string? TemplateParameters { get; private set; }

    public Guid? RequestId { get; private set; }
    public OutboxStatus Status { get; private set; }
    public int Attempts { get; private set; }
    public string? LastError { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? NextAttemptAt { get; private set; }
    public DateTimeOffset? SentAt { get; private set; }

    public static OutboxMessage Create(NotificationChannel channel, string recipient, string subject, string body, string? templateParameters, Guid? requestId, DateTimeOffset now) => new()
    {
        Channel = channel,
        Recipient = recipient,
        Subject = subject,
        Body = body,
        TemplateParameters = templateParameters,
        RequestId = requestId,
        Status = OutboxStatus.Pending,
        CreatedAt = now,
        NextAttemptAt = now,
    };

    public void MarkSent(DateTimeOffset now)
    {
        Status = OutboxStatus.Sent;
        Attempts++;
        SentAt = now;
        LastError = null;
        NextAttemptAt = null;
    }

    /// <summary>Records a failed attempt: retried later (1, 4, 9, 16 minutes), then given up.</summary>
    public void MarkFailed(string error, DateTimeOffset now)
    {
        Attempts++;
        LastError = error.Length > 1000 ? error[..1000] : error;
        if (Attempts >= MaxAttempts)
        {
            Status = OutboxStatus.Failed;
            NextAttemptAt = null;
        }
        else
        {
            NextAttemptAt = now.AddMinutes(Attempts * Attempts);
        }
    }
}

/// <summary>Which channel "back in stock" messages use. One row.</summary>
public sealed class NotificationSettings
{
    public const int SingletonId = 1;

    // Required by EF Core.
    private NotificationSettings() { }

    public int Id { get; private set; } = SingletonId;
    public NotificationChannel Channel { get; private set; } = NotificationChannel.Email;
    public DateTimeOffset UpdatedAt { get; private set; }

    public static NotificationSettings Default(DateTimeOffset now) => new() { UpdatedAt = now };

    public void SetChannel(NotificationChannel channel, DateTimeOffset now)
    {
        Channel = channel;
        UpdatedAt = now;
    }
}
