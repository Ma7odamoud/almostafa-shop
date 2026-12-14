using System.Net.Mail;
using System.Security.Cryptography;
using AlMostafa.Domain.Common;
using AlMostafa.Domain.Ordering;

namespace AlMostafa.Domain.Notifications;

public enum BackInStockStatus
{
    /// <summary>Waiting for the fabric to be available again.</summary>
    Waiting = 0,

    /// <summary>The one message was queued; the request is closed.</summary>
    Notified = 1,

    /// <summary>The customer asked to stop (unsubscribe link).</summary>
    Cancelled = 2,
}

/// <summary>
/// "Tell me when it is back" (plan §3.7): one message per customer per fabric, then the request closes.
/// </summary>
public sealed class BackInStockRequest
{
    public const int MaxEmailLength = 254;

    // Required by EF Core.
    private BackInStockRequest()
    {
        FabricId = string.Empty;
        Phone = string.Empty;
        Token = string.Empty;
    }

    public Guid Id { get; private set; }
    public string FabricId { get; private set; }

    /// <summary>International form, +201XXXXXXXXX.</summary>
    public string Phone { get; private set; }

    public string? Email { get; private set; }

    /// <summary>The customer agreed to receive this one message.</summary>
    public bool Consent { get; private set; }

    public BackInStockStatus Status { get; private set; }

    /// <summary>Secret for the unsubscribe link.</summary>
    public string Token { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? NotifiedAt { get; private set; }
    public DateTimeOffset? CancelledAt { get; private set; }

    public static BackInStockRequest Create(string fabricId, string? phone, string? email, bool consent, bool emailRequired, DateTimeOffset now)
    {
        if (!consent)
            throw new DomainException("consent_required", "Please agree to receive the message.");
        var normalizedEmail = NormalizeEmail(email);
        if (emailRequired && normalizedEmail is null)
            throw new DomainException("email_required", "Please enter your e-mail address: notifications are sent by e-mail for now.");
        return new BackInStockRequest
        {
            Id = Guid.NewGuid(),
            FabricId = fabricId,
            Phone = EgyptianMobile.Normalize(phone),
            Email = normalizedEmail,
            Consent = true,
            Status = BackInStockStatus.Waiting,
            Token = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(24)),
            CreatedAt = now,
        };
    }

    public void MarkNotified(DateTimeOffset now)
    {
        if (Status != BackInStockStatus.Waiting) return;
        Status = BackInStockStatus.Notified;
        NotifiedAt = now;
    }

    public void Cancel(DateTimeOffset now)
    {
        if (Status != BackInStockStatus.Waiting) return;
        Status = BackInStockStatus.Cancelled;
        CancelledAt = now;
    }

    /// <summary>Adds an e-mail to an existing waiting request (the customer asked again with one).</summary>
    public void AddEmail(string? email)
    {
        if (NormalizeEmail(email) is { } e) Email = e;
    }

    private static string? NormalizeEmail(string? email)
    {
        var trimmed = (email ?? string.Empty).Trim();
        if (trimmed.Length == 0) return null;
        if (trimmed.Length > MaxEmailLength || !MailAddress.TryCreate(trimmed, out var parsed) || parsed.Address != trimmed || !trimmed.Contains('.', StringComparison.Ordinal))
            throw new DomainException("invalid_email", "Please enter a valid e-mail address.");
        return trimmed.ToLowerInvariant();
    }
}
