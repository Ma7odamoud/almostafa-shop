using System.Net;
using System.Net.Http.Json;
using AlMostafa.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace AlMostafa.IntegrationTests;

/// <summary>Phase 3: price and stock come live from the shop; the 10-metre rule; "tell me when it is back".</summary>
public class StockOnWebsiteTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task<System.Text.Json.JsonElement> ShownAsync(string id) =>
        // A fresh query string each time: the public cache (5 seconds) is not what these tests are about.
        await (await factory.CreateClient().GetAsync($"/api/v1/fabrics/{id}?t={Guid.NewGuid():N}", TestContext.Current.CancellationToken)).JsonAsync();

    [Fact]
    public async Task Only_fabrics_the_owner_puts_on_the_website_appear()
    {
        var shopId = await factory.AddShopFabricAsync("قماش مش معروض", 50m, 20m, show: false);
        await factory.RunBackgroundAsync();
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().GetAsync($"/api/v1/fabrics/sys-{shopId}?t={Guid.NewGuid():N}", TestContext.Current.CancellationToken)).StatusCode);

        await factory.SetShopFabricAsync(shopId, show: true);
        await factory.RunBackgroundAsync();
        Assert.Equal("قماش مش معروض", (await ShownAsync($"sys-{shopId}")).GetProperty("nameAr").GetString());

        await factory.SetShopFabricAsync(shopId, archived: true);
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().GetAsync($"/api/v1/fabrics/sys-{shopId}?t={Guid.NewGuid():N}", TestContext.Current.CancellationToken)).StatusCode);
    }

    [Theory]
    [InlineData(12.0, "available", null)]
    [InlineData(10.0, "available", null)]
    [InlineData(8.0, "available", 8.0)]
    [InlineData(0.5, "available", 0.5)]
    [InlineData(0.0, "sold_out", null)]
    public async Task Remaining_meters_are_shown_only_below_ten(double meters, string status, double? remaining)
    {
        var id = await factory.ListedFabricAsync("قماش " + meters, meters: (decimal)meters);
        var body = await ShownAsync(id);
        Assert.Equal(status, body.GetProperty("availability").GetString());
        if (remaining is null) Assert.Equal(System.Text.Json.JsonValueKind.Null, body.GetProperty("remainingMeters").ValueKind);
        else Assert.Equal((decimal)remaining.Value, body.GetProperty("remainingMeters").GetDecimal());
        Assert.False(body.TryGetProperty("stockMeters", out _));
    }

    [Fact]
    public async Task Reserved_meters_are_not_available_and_a_sale_in_the_shop_shows_at_once()
    {
        var id = await factory.ListedFabricAsync("قماش محجوز", meters: 12m);
        await factory.SetShopFabricAsync(Shop.ShopId(id), reserved: 4m); // a tailoring order took 4 m
        Assert.Equal(8m, (await ShownAsync(id)).GetProperty("remainingMeters").GetDecimal());
        await factory.SetShopFabricAsync(Shop.ShopId(id), meters: 6m); // 6 m sold in the shop
        Assert.Equal(2m, (await ShownAsync(id)).GetProperty("remainingMeters").GetDecimal());
    }

    [Fact]
    public async Task No_price_in_the_shop_means_price_upon_inquiry()
    {
        var id = await factory.ListedFabricAsync("قماش بدون سعر", price: null);
        Assert.Equal(0m, (await ShownAsync(id)).GetProperty("pricePerMeter").GetDecimal());
        await factory.SetShopFabricAsync(Shop.ShopId(id), price: 175.5m);
        Assert.Equal(175.5m, (await ShownAsync(id)).GetProperty("pricePerMeter").GetDecimal());
    }

    [Fact]
    public async Task Back_in_stock_sends_one_email_when_the_shop_buys_more()
    {
        var ct = TestContext.Current.CancellationToken;
        var id = await factory.ListedFabricAsync("صوف رمادي", meters: 0m);
        var client = factory.CreateClient();
        object Ask(string? email = "client@example.com") => new { phone = "01012345678", email, consent = true };

        var noEmail = await client.PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", Ask(null), ct);
        Assert.Equal(HttpStatusCode.BadRequest, noEmail.StatusCode);
        Assert.Equal("email_required", (await noEmail.JsonAsync()).GetProperty("code").GetString());
        var noConsent = await client.PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", new { phone = "01012345678", email = "a@b.co", consent = false }, ct);
        Assert.Equal("consent_required", (await noConsent.JsonAsync()).GetProperty("code").GetString());

        var first = await (await client.PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", Ask(), ct)).JsonAsync();
        Assert.Equal("email", first.GetProperty("channel").GetString());
        Assert.False(first.GetProperty("alreadyWaiting").GetBoolean());
        Assert.True((await (await client.PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", Ask(), ct)).JsonAsync()).GetProperty("alreadyWaiting").GetBoolean());

        await factory.RunBackgroundAsync();
        Assert.DoesNotContain(factory.Sent.All, m => m.Recipient == "client@example.com" && m.Body.Contains("صوف رمادي", StringComparison.Ordinal));

        await factory.SetShopFabricAsync(Shop.ShopId(id), meters: 30m); // a new purchase in the shop
        await factory.RunBackgroundAsync();
        await factory.RunBackgroundAsync();
        var sent = factory.Sent.All.Where(m => m.Recipient == "client@example.com" && m.Body.Contains("صوف رمادي", StringComparison.Ordinal)).ToList();
        var mail = Assert.Single(sent);
        Assert.Equal(NotificationChannel.Email, mail.Channel);
        Assert.Contains($"https://shop.test/fabrics/{id}", mail.Body, StringComparison.Ordinal);
        Assert.Contains("https://shop.test/notify/unsubscribe?token=", mail.Body, StringComparison.Ordinal);

        // Available now: asking is refused (order it instead).
        var inStock = await client.PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", Ask(), ct);
        Assert.Equal(HttpStatusCode.Conflict, inStock.StatusCode);
    }

    [Fact]
    public async Task A_customer_can_unsubscribe_with_the_link_token()
    {
        var ct = TestContext.Current.CancellationToken;
        var id = await factory.ListedFabricAsync("كتان نفد", meters: 0m);
        (await factory.CreateClient().PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", new { phone = "01111111111", email = "stop@example.com", consent = true }, ct)).EnsureSuccessStatusCode();
        var token = await factory.WithDbAsync(db => db.BackInStockRequests.Where(r => r.FabricId == id).Select(r => r.Token).SingleAsync(ct));

        var result = await (await factory.CreateClient().PostAsync($"/api/v1/notify/unsubscribe?token={token}", null, ct)).JsonAsync();
        Assert.Equal("كتان نفد", result.GetProperty("fabricNameAr").GetString());
        await factory.SetShopFabricAsync(Shop.ShopId(id), meters: 5m);
        await factory.RunBackgroundAsync();
        Assert.DoesNotContain(factory.Sent.All, m => m.Recipient == "stop@example.com");
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().PostAsync("/api/v1/notify/unsubscribe?token=wrong", null, ct)).StatusCode);
    }

    [Fact]
    public async Task Admin_sees_who_is_waiting_and_can_switch_to_whatsapp_once_it_is_set_up()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var id = await factory.ListedFabricAsync("قطن أبيض", meters: 0m);
        (await factory.CreateClient().PostAsJsonAsync($"/api/v1/fabrics/{id}/notify-me", new { phone = "01222222222", email = "w@example.com", consent = true }, ct)).EnsureSuccessStatusCode();

        var waiting = await (await admin.GetAsync("/api/v1/admin/back-in-stock", ct)).JsonAsync();
        var row = waiting.EnumerateArray().Single(f => f.GetProperty("fabricId").GetString() == id);
        var customer = row.GetProperty("customers")[0];
        Assert.Equal("+201222222222", customer.GetProperty("phone").GetString());
        Assert.StartsWith("https://wa.me/201222222222?text=", customer.GetProperty("whatsAppLink").GetString(), StringComparison.Ordinal);

        factory.WhatsAppConfigured = false;
        var refused = await admin.PutAsJsonAsync("/api/v1/admin/notification-settings", new { channel = "whatsapp" }, ct);
        Assert.Equal("whatsapp_not_configured", (await refused.JsonAsync()).GetProperty("code").GetString());

        factory.WhatsAppConfigured = true;
        try
        {
            var set = await (await admin.PutAsJsonAsync("/api/v1/admin/notification-settings", new { channel = "whatsapp" }, ct)).JsonAsync();
            Assert.Equal("whatsapp", set.GetProperty("channel").GetString());
            await factory.SetShopFabricAsync(Shop.ShopId(id), meters: 9m);
            await factory.RunBackgroundAsync();
            var message = Assert.Single(factory.Sent.All, m => m.Recipient == "+201222222222");
            Assert.Equal(NotificationChannel.WhatsApp, message.Channel);
            Assert.Contains("قطن أبيض", System.Text.Json.JsonSerializer.Deserialize<string[]>(message.TemplateParameters!)!);
        }
        finally
        {
            await admin.PutAsJsonAsync("/api/v1/admin/notification-settings", new { channel = "email" }, ct);
            factory.WhatsAppConfigured = false;
        }
    }
}
