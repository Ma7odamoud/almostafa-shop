using System.Net;
using System.Net.Http.Json;

namespace AlMostafa.IntegrationTests;

public class FeaturedFabricsApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Admin_featured_fabrics_endpoints_require_authentication()
    {
        var ct = TestContext.Current.CancellationToken;
        var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/admin/featured-fabrics", ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PutAsJsonAsync("/api/v1/admin/featured-fabrics",
            new { fabricIds = new[] { "fab-001", "fab-002", "fab-003" } }, ct)).StatusCode);
    }

    [Fact]
    public async Task Admin_can_save_and_order_three_featured_fabrics_and_public_endpoint_reflects_them()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();

        var f1 = await factory.PresentedFabricAsync(admin, "Featured Wool One", price: 1200m, meters: 30m, nameAr: "صوف ١");
        var f2 = await factory.PresentedFabricAsync(admin, "Featured Cashmere Two", price: 1800m, meters: 25m, nameAr: "كاشمير ٢");
        var f3 = await factory.PresentedFabricAsync(admin, "Featured Linen Three", price: 950m, meters: 40m, nameAr: "كتان ٣");
        var f4 = await factory.PresentedFabricAsync(admin, "Featured Silk Four", price: 2100m, meters: 15m, nameAr: "حرير ٤");

        // Place a non-cancelled order for f4 so bestseller preview query runs cleanly against SQL Server.
        var orderRes = await factory.CreateClient().PostAsJsonAsync("/api/v1/orders", new
        {
            name = "Test Buyer",
            phone = "01012345678",
            governorate = "cairo",
            area = "Downtown",
            address = "10 Talaat Harb St",
            paymentMethod = "cod",
            items = new[] { new { fabricId = f4, meters = 4.0m } },
        }, ct);
        Assert.Equal(HttpStatusCode.Created, orderRes.StatusCode);

        var selected = new[] { f3, f1, f2 };
        var saveResponse = await admin.PutAsJsonAsync("/api/v1/admin/featured-fabrics", new { fabricIds = selected }, ct);
        Assert.Equal(HttpStatusCode.OK, saveResponse.StatusCode);

        var savedJson = await saveResponse.JsonAsync();
        Assert.Equal("manual", savedJson.GetProperty("activeSource").GetString());
        Assert.True(savedJson.GetProperty("updatedThisMonth").GetBoolean());
        Assert.Equal(selected, savedJson.GetProperty("savedFabricIds").EnumerateArray().Select(x => x.GetString()!).ToArray());
        var bestsellers = savedJson.GetProperty("bestsellerPreview").EnumerateArray().Select(x => x.GetProperty("fabricId").GetString()!).ToArray();
        Assert.Contains(f4, bestsellers);

        // Public endpoint reflects the saved manual selection in exact order.
        var publicResponse = await factory.CreateClient().GetAsync("/api/v1/fabrics/featured", ct);
        Assert.Equal(HttpStatusCode.OK, publicResponse.StatusCode);
        var publicJson = await publicResponse.JsonAsync();
        Assert.Equal("manual", publicJson.GetProperty("source").GetString());
        Assert.Equal(selected, publicJson.GetProperty("items").EnumerateArray().Select(x => x.GetProperty("id").GetString()!).ToArray());
    }

    [Fact]
    public async Task Saving_invalid_featured_fabrics_count_or_duplicates_returns_400()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();

        var tooFew = await admin.PutAsJsonAsync("/api/v1/admin/featured-fabrics", new { fabricIds = new[] { "fab-001", "fab-002" } }, ct);
        Assert.Equal(HttpStatusCode.BadRequest, tooFew.StatusCode);

        var dupes = await admin.PutAsJsonAsync("/api/v1/admin/featured-fabrics", new { fabricIds = new[] { "fab-001", "fab-001", "fab-002" } }, ct);
        Assert.Equal(HttpStatusCode.BadRequest, dupes.StatusCode);
    }
}
