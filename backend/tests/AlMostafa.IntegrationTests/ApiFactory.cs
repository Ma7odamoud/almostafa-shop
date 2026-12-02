using AlMostafa.Application.Notifications;
using AlMostafa.Domain.Notifications;
using AlMostafa.Infrastructure.Persistence;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace AlMostafa.IntegrationTests;

/// <summary>
/// Boots the real API against a throw-away SQL Server database (migrated + legacy-imported on startup).
/// DbServer: env var <c>TEST_DATABASE</c> (a SqlClient connection string without Database), default localhost\SQL2025 with Windows auth.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "admin@test.local";
    public const string AdminPassword = "integration-test-pw";

    private readonly string _database = "almostafa_test_" + Guid.NewGuid().ToString("N")[..12];
    private readonly string _uploads = Path.Combine(Path.GetTempPath(), "almostafa-uploads-" + Guid.NewGuid().ToString("N"));

    public string OriginalsPath { get; } = Path.Combine(Path.GetTempPath(), "almostafa-originals-" + Guid.NewGuid().ToString("N"));

    private static string DbServer =>
        Environment.GetEnvironmentVariable("TEST_DATABASE")
        ?? @"Server=localhost\SQL2025;Integrated Security=True;TrustServerCertificate=True";

    public string ConnectionString => new SqlConnectionStringBuilder(DbServer) { InitialCatalog = _database }.ConnectionString;

    protected virtual int LoginPerMinute => 1000;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        var legacy = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/legacy"));
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Database", ConnectionString);
        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("Database:CreateSystemStandIn", "true");
        builder.UseSetting("Notifications:IntervalSeconds", "0"); // tests run the background steps themselves
        builder.UseSetting("Notifications:PublicSiteUrl", "https://shop.test");
        builder.UseSetting("Admin:Email", AdminEmail);
        builder.UseSetting("Admin:Password", AdminPassword);
        builder.UseSetting("LegacyImport:DataPath", legacy);
        builder.UseSetting("Storage:UploadsPath", _uploads);
        builder.UseSetting("Storage:OriginalsPath", OriginalsPath);
        builder.UseSetting("Auth:SecureCookies", "false");
        builder.UseSetting("RateLimiting:GlobalPerMinute", "100000");
        builder.UseSetting("RateLimiting:OrdersPerMinute", "100000");
        builder.UseSetting("RateLimiting:LoginPerMinute", LoginPerMinute.ToString(System.Globalization.CultureInfo.InvariantCulture));
        builder.UseSetting("Serilog:MinimumLevel:Default", "Warning");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<INotificationSender>();
            services.AddSingleton(Sent);
            services.AddScoped<INotificationSender>(_ => new FakeSender(NotificationChannel.Email, Sent, () => EmailConfigured));
            services.AddScoped<INotificationSender>(_ => new FakeSender(NotificationChannel.WhatsApp, Sent, () => WhatsAppConfigured));
        });
    }

    /// <summary>Messages "sent" by the fake e-mail and WhatsApp senders.</summary>
    public SentMessages Sent { get; } = new();

    public bool EmailConfigured { get; set; } = true;
    public bool WhatsAppConfigured { get; set; }

    public async Task<T> WithDbAsync<T>(Func<AppDbContext, Task<T>> action)
    {
        await using var scope = Services.CreateAsyncScope();
        return await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    public ValueTask InitializeAsync()
    {
        _ = DbServer; // Database is created by the API's migration on first client creation.
        return ValueTask.CompletedTask;
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        SqlConnection.ClearAllPools();
        await using var conn = new SqlConnection(DbServer);
        await conn.OpenAsync();
        await using var cmd = new SqlCommand(
            $"IF DB_ID(N'{_database}') IS NOT NULL BEGIN ALTER DATABASE [{_database}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{_database}]; END",
            conn);
        await cmd.ExecuteNonQueryAsync();
        if (Directory.Exists(_uploads)) Directory.Delete(_uploads, recursive: true);
        if (Directory.Exists(OriginalsPath)) Directory.Delete(OriginalsPath, recursive: true);
        GC.SuppressFinalize(this);
    }
}

public sealed class StrictLoginLimitFactory : ApiFactory
{
    protected override int LoginPerMinute => 2;
}

public sealed class SentMessages
{
    private readonly List<OutboxMessage> _items = [];

    public void Add(OutboxMessage m)
    {
        lock (_items) _items.Add(m);
    }

    public IReadOnlyList<OutboxMessage> All
    {
        get { lock (_items) return [.. _items]; }
    }
}

internal sealed class FakeSender(NotificationChannel channel, SentMessages sent, Func<bool> configured) : INotificationSender
{
    public NotificationChannel Channel => channel;
    public bool IsConfigured => configured();

    public Task SendAsync(OutboxMessage message, CancellationToken cancellationToken)
    {
        sent.Add(message);
        return Task.CompletedTask;
    }
}
