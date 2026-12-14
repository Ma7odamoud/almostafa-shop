using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;

namespace AlMostafa.IntegrationTests;

public class OrderApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Order_total_is_computed_from_catalogue_prices_not_client_values()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var id = await factory.PresentedFabricAsync(admin, "Integration Silk", price: 40m);

        var response = await factory.CreateClient().PostAsJsonAsync("/api/v1/orders", new
        {
            items = new[] { new { fabricId = id, meters = 2.5m, pricePerMeter = 0.01m, fabricNameEn = "fake" } },
            total = 0.01m,
            name = "Customer",
            phone = "01012345678",
            governorate = "cairo",
            area = "Zamalek",
            address = "Cairo",
            paymentMethod = "cod",
        }, ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.JsonAsync();
        Assert.Equal(100m, body.GetProperty("total").GetDecimal());

        var orderId = body.GetProperty("orderId").GetString();
        var stored = await factory.WithDbAsync(db => db.Orders.SingleAsync(o => o.Id == orderId, ct));
        Assert.Equal("Integration Silk", stored.Items.Single().FabricName.En);
        Assert.Equal(40m, stored.Items.Single().PricePerMeter);
        Assert.Equal("+201012345678", stored.CustomerPhone);
        Assert.Equal("cairo", stored.Governorate);
    }

    [Fact]
    public async Task Fabrics_not_on_the_website_or_unknown_cannot_be_ordered()
    {
        var ct = TestContext.Current.CancellationToken;
        var hidden = await factory.ListedFabricAsync("Taken off the website");
        await factory.SetShopFabricAsync(Shop.ShopId(hidden), show: false);

        var response = await factory.CreateClient().PostAsJsonAsync("/api/v1/orders", new
        {
            items = new[] { new { fabricId = hidden, meters = 1m }, new { fabricId = "nope", meters = 1m } },
            name = "A", phone = "01012345678", governorate = "giza", area = "Dokki", address = "B", paymentMethod = "card",
        }, ct);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("fabric_unavailable", (await response.JsonAsync()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Sold_out_fabrics_and_more_meters_than_available_are_refused()
    {
        var ct = TestContext.Current.CancellationToken;
        var id = await factory.ListedFabricAsync("Almost gone", meters: 3m);
        object Order(decimal meters) => new
        {
            items = new[] { new { fabricId = id, meters } },
            name = "A", phone = "01012345678", governorate = "giza", area = "Dokki", address = "B", paymentMethod = "card",
        };

        var tooMuch = await factory.CreateClient().PostAsJsonAsync("/api/v1/orders", Order(3.5m), ct);
        Assert.Equal(HttpStatusCode.Conflict, tooMuch.StatusCode);
        var problem = await tooMuch.JsonAsync();
        Assert.Equal("not_enough_stock", problem.GetProperty("code").GetString());
        Assert.Contains("3 m", problem.GetProperty("detail").GetString(), StringComparison.Ordinal);

        await factory.SetShopFabricAsync(Shop.ShopId(id), meters: 0m); // sold in the shop
        var soldOut = await factory.CreateClient().PostAsJsonAsync("/api/v1/orders", Order(1m), ct);
        Assert.Equal(HttpStatusCode.Conflict, soldOut.StatusCode);
        Assert.Equal("fabric_sold_out", (await soldOut.JsonAsync()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Invalid_order_returns_field_errors()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/v1/orders",
            new { items = new[] { new { fabricId = "fab-001", meters = 0.1m } }, name = "", phone = "123", governorate = "aswan", area = "", address = "", paymentMethod = "barter" },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.JsonAsync()).GetProperty("errors");
        Assert.True(errors.TryGetProperty("name", out _));
        Assert.True(errors.TryGetProperty("address", out _));
        Assert.True(errors.TryGetProperty("paymentMethod", out _));
        Assert.True(errors.TryGetProperty("items[0].meters", out _));
        Assert.True(errors.TryGetProperty("phone", out _));
        Assert.True(errors.TryGetProperty("governorate", out _));
        Assert.True(errors.TryGetProperty("area", out _));
    }

    [Fact]
    public async Task Malformed_json_returns_400()
    {
        var response = await factory.CreateClient().PostAsync("/api/v1/orders",
            new StringContent("{not json", System.Text.Encoding.UTF8, "application/json"), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Checkout_options_list_delivery_areas_and_payment_methods()
    {
        var body = await (await factory.CreateClient().GetAsync("/api/v1/orders/options", TestContext.Current.CancellationToken)).JsonAsync();

        Assert.Equal(["cairo", "giza"], body.GetProperty("governorates").EnumerateArray().Select(g => g.GetProperty("value").GetString()));
        Assert.Equal(["cod", "wallet", "card"], body.GetProperty("paymentMethods").EnumerateArray().Select(g => g.GetProperty("value").GetString()));
    }
}
