using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Text.Json;
using AlMostafa.Application.Notifications;
using AlMostafa.Domain.Notifications;
using Microsoft.Extensions.Options;

namespace AlMostafa.Infrastructure.Notifications;

/// <summary>E-mail through an external SMTP server (on the free hosting plan: Gmail with an app password).</summary>
internal sealed class SmtpEmailSender(IOptions<NotificationOptions> options) : INotificationSender
{
    private SmtpOptions Smtp => options.Value.Smtp;

    public NotificationChannel Channel => NotificationChannel.Email;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Smtp.Host) && !string.IsNullOrWhiteSpace(Smtp.User) && !string.IsNullOrWhiteSpace(Smtp.Password);

    public async Task SendAsync(OutboxMessage message, CancellationToken cancellationToken)
    {
        using var mail = new MailMessage
        {
            From = new MailAddress(string.IsNullOrWhiteSpace(Smtp.From) ? Smtp.User! : Smtp.From, Smtp.FromName),
            Subject = message.Subject,
            Body = message.Body,
            IsBodyHtml = false,
            BodyEncoding = System.Text.Encoding.UTF8,
            SubjectEncoding = System.Text.Encoding.UTF8,
        };
        mail.To.Add(message.Recipient);
        using var client = new SmtpClient(Smtp.Host, Smtp.Port)
        {
            EnableSsl = Smtp.EnableSsl,
            Credentials = new NetworkCredential(Smtp.User, Smtp.Password),
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 30_000,
        };
        await client.SendMailAsync(mail, cancellationToken);
    }
}

/// <summary>
/// WhatsApp Business Platform (Cloud API): a template message (approved by Meta) with two values, the fabric name
/// and its link.
/// </summary>
internal sealed class WhatsAppSender(IHttpClientFactory httpClients, IOptions<NotificationOptions> options) : INotificationSender
{
    public const string HttpClientName = "whatsapp";

    private WhatsAppOptions Wa => options.Value.WhatsApp;

    public NotificationChannel Channel => NotificationChannel.WhatsApp;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Wa.AccessToken) && !string.IsNullOrWhiteSpace(Wa.PhoneNumberId) && !string.IsNullOrWhiteSpace(Wa.TemplateName);

    public async Task SendAsync(OutboxMessage message, CancellationToken cancellationToken)
    {
        var values = message.TemplateParameters is { } json ? JsonSerializer.Deserialize<string[]>(json) ?? [] : [];
        var body = new
        {
            messaging_product = "whatsapp",
            to = message.Recipient.TrimStart('+'),
            type = "template",
            template = new
            {
                name = Wa.TemplateName,
                language = new { code = Wa.LanguageCode },
                components = new[]
                {
                    new { type = "body", parameters = values.Select(v => new { type = "text", text = v }).ToArray() },
                },
            },
        };
        using var request = new HttpRequestMessage(HttpMethod.Post, $"https://graph.facebook.com/{Wa.ApiVersion}/{Wa.PhoneNumberId}/messages")
        {
            Content = JsonContent.Create(body),
        };
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", Wa.AccessToken);
        using var response = await httpClients.CreateClient(HttpClientName).SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var detail = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new InvalidOperationException($"WhatsApp answered {(int)response.StatusCode}: {detail}");
        }
    }
}
