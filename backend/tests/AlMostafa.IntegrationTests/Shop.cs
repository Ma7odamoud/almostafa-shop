using System.Data.Common;
using AlMostafa.Application.Catalog;
using AlMostafa.Application.Notifications;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace AlMostafa.IntegrationTests;

/// <summary>
/// The shop system's side, as the stand-in tables in the test database: the owner adds fabrics, sells them, puts them
/// on the website. The website reads them through dbo.v_website_fabrics.
/// </summary>
internal static class Shop
{
    public static async Task<int> AddShopFabricAsync(this ApiFactory factory, string name, decimal? price = 50m, decimal meters = 20m, string? type = null, bool show = true)
    {
        int? typeId = type is null ? null : await ScalarAsync(factory,
            "IF NOT EXISTS (SELECT 1 FROM dbo.fabric_types WHERE name = @n) INSERT dbo.fabric_types(name) VALUES (@n); SELECT id FROM dbo.fabric_types WHERE name = @n",
            ("@n", type));
        return await ScalarAsync(factory,
            "INSERT dbo.fabrics(sku, name, type_id, default_sell_price, stock_qty, show_on_website) VALUES (@sku, @name, @type, @price, @qty, @show); SELECT CAST(SCOPE_IDENTITY() AS INT)",
            ("@sku", "T-" + Guid.NewGuid().ToString("N")[..10]), ("@name", name), ("@type", (object?)typeId ?? DBNull.Value),
            ("@price", price is null ? DBNull.Value : (long)(price.Value * 100)), ("@qty", (long)(meters * 100)), ("@show", show));
    }

    /// <summary>What happens in the shop: a sale, a purchase, a reservation, the website switch, archiving.</summary>
    public static Task SetShopFabricAsync(this ApiFactory factory, int id, decimal? meters = null, decimal? reserved = null, bool? show = null, bool? archived = null, decimal? price = null) =>
        ExecAsync(factory,
            """
            UPDATE dbo.fabrics SET
              stock_qty = COALESCE(@qty, stock_qty), reserved_qty = COALESCE(@res, reserved_qty),
              show_on_website = COALESCE(@show, show_on_website), is_archived = COALESCE(@arch, is_archived),
              default_sell_price = CASE WHEN @setPrice = 1 THEN @price ELSE default_sell_price END, updated_at = SYSDATETIME()
            WHERE id = @id
            """,
            ("@id", id), ("@qty", meters is null ? DBNull.Value : (long)(meters.Value * 100)), ("@res", reserved is null ? DBNull.Value : (long)(reserved.Value * 100)),
            ("@show", (object?)show ?? DBNull.Value), ("@arch", (object?)archived ?? DBNull.Value),
            ("@setPrice", price is null ? 0 : 1), ("@price", price is > 0 ? (long)(price.Value * 100) : DBNull.Value));

    /// <summary>One round of the website's background work (new listings, back-in-stock messages, sending).</summary>
    public static async Task RunBackgroundAsync(this ApiFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<FabricManagementService>().EnsurePresentationsAsync(CancellationToken.None);
        var notifications = scope.ServiceProvider.GetRequiredService<BackInStockService>();
        await notifications.QueueReadyAsync(CancellationToken.None);
        await notifications.SendDueAsync(CancellationToken.None);
    }

    /// <summary>A shop fabric put on the website; returns its website id.</summary>
    public static async Task<string> ListedFabricAsync(this ApiFactory factory, string name, decimal? price = 50m, decimal meters = 20m, string? type = null)
    {
        var id = await factory.AddShopFabricAsync(name, price, meters, type);
        await factory.RunBackgroundAsync();
        return FabricManagementService.AutoIdPrefix + id;
    }

    public static int ShopId(string websiteId) => int.Parse(websiteId[FabricManagementService.AutoIdPrefix.Length..], System.Globalization.CultureInfo.InvariantCulture);

    private static Task<int> ScalarAsync(ApiFactory factory, string sql, params (string Name, object Value)[] parameters) =>
        factory.WithDbAsync(async db =>
        {
            var conn = db.Database.GetDbConnection();
            await conn.OpenAsync();
            await using var cmd = Command(conn, sql, parameters);
            return Convert.ToInt32(await cmd.ExecuteScalarAsync(), System.Globalization.CultureInfo.InvariantCulture);
        });

    private static Task<int> ExecAsync(ApiFactory factory, string sql, params (string Name, object Value)[] parameters) =>
        factory.WithDbAsync(async db =>
        {
            var conn = db.Database.GetDbConnection();
            await conn.OpenAsync();
            await using var cmd = Command(conn, sql, parameters);
            return await cmd.ExecuteNonQueryAsync();
        });

    private static DbCommand Command(DbConnection conn, string sql, (string Name, object Value)[] parameters)
    {
        var cmd = conn.CreateCommand();
        cmd.CommandText = sql;
        foreach (var (name, value) in parameters)
        {
            var p = cmd.CreateParameter();
            p.ParameterName = name;
            p.Value = value;
            cmd.Parameters.Add(p);
        }
        return cmd;
    }
}
