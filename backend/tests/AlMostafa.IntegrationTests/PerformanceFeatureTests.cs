using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;

namespace AlMostafa.IntegrationTests;

public class PerformanceFeatureTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Cached_listing_is_refreshed_after_an_admin_change_and_follows_the_shop_within_seconds()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var anon = factory.CreateClient();
        var id = await factory.PresentedFabricAsync(admin, "Cache Probe Cloth", price: 100m);

        async Task<string?> PublicName()
        {
            var list = await (await anon.GetAsync("/api/v1/fabrics?search=cache%20probe", ct)).JsonAsync();
            return list.GetProperty("items").EnumerateArray().Select(f => f.GetProperty("nameAr").GetString()).FirstOrDefault();
        }

        Assert.Equal("حرير", await PublicName());
        Assert.Equal("حرير", await PublicName()); // served from cache
        await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{id}/display", TestHelpers.Display("Cache Probe Cloth", "حرير طبيعي"), ct);
        Assert.Equal("حرير طبيعي", await PublicName());

        // Hidden in the shop: gone from the website once the short cache expires.
        await factory.SetShopFabricAsync(Shop.ShopId(id), show: false);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync($"/api/v1/fabrics/{id}", ct)).StatusCode);
        await Task.Delay(TimeSpan.FromSeconds(6), ct);
        Assert.Null(await PublicName());
    }

    [Fact]
    public async Task Listing_returns_card_sized_summaries_without_descriptions()
    {
        await factory.ListedFabricAsync("Card fabric");
        var item = (await (await factory.CreateClient().GetAsync("/api/v1/fabrics?pageSize=1", TestContext.Current.CancellationToken)).JsonAsync())
            .GetProperty("items")[0];

        Assert.True(item.TryGetProperty("nameEn", out _));
        Assert.True(item.TryGetProperty("photos", out _));
        Assert.False(item.TryGetProperty("descriptionEn", out _));
        Assert.False(item.TryGetProperty("compositionEn", out _));
        Assert.False(item.TryGetProperty("stockMeters", out _)); // the exact stock is never published
    }

    [Theory]
    [InlineData("أزرق")]
    [InlineData("ازرق")]
    [InlineData("اَزْرَق")]
    public async Task Arabic_search_matches_common_spelling_variants(string query)
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        if (!(await (await factory.CreateClient().GetAsync("/api/v1/fabrics?search=royal", ct)).JsonAsync()).GetProperty("items").EnumerateArray().Any())
            await factory.PresentedFabricAsync(admin, "Royal Blue Linen", price: 90m, material: "linen", nameAr: "كتان أزرق ملكي");

        var body = await (await factory.CreateClient().GetAsync("/api/v1/fabrics?search=" + Uri.EscapeDataString(query), ct)).JsonAsync();
        Assert.Contains(body.GetProperty("items").EnumerateArray(), f => f.GetProperty("nameEn").GetString() == "Royal Blue Linen");
    }

    [Fact]
    public async Task Similar_fabrics_rank_same_category_and_material_first_and_exclude_the_fabric_itself()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        Task<string> Create(string name, string type, string material, string color) =>
            factory.PresentedFabricAsync(admin, name, type: type, material: material, color: color);

        var target = await Create("Sim Target", "معطف", "mohair", "olive");
        var best = await Create("Sim Best", "معطف", "mohair", "olive");
        var sameCategory = await Create("Sim Category", "معطف", "silk", "white");
        await Create("Sim Unrelated", "بنطلون", "cotton", "white");

        var similar = await (await factory.CreateClient().GetAsync($"/api/v1/fabrics/{target}/similar?limit=4", ct)).JsonAsync();
        var ids = similar.EnumerateArray().Select(f => f.GetProperty("id").GetString()).ToList();

        Assert.Equal(best, ids[0]);
        Assert.Contains(sameCategory, ids);
        Assert.DoesNotContain(target, ids);
        Assert.DoesNotContain(similar.EnumerateArray(), f => f.GetProperty("nameEn").GetString() == "Sim Unrelated");
    }

    [Fact]
    public async Task Repeating_an_order_submission_with_the_same_key_creates_one_order()
    {
        var ct = TestContext.Current.CancellationToken;
        var client = factory.CreateClient();
        var key = Guid.NewGuid().ToString();
        var fabricId = await factory.ListedFabricAsync("Idempotency fabric");
        var body = new { items = new[] { new { fabricId, meters = 2m } }, name = "Idem", phone = "01012345678", governorate = "cairo", area = "Maadi", address = "x", paymentMethod = "cod" };
        HttpRequestMessage Request() => new(HttpMethod.Post, "/api/v1/orders") { Content = JsonContent.Create(body), Headers = { { "Idempotency-Key", key } } };

        // A double tap: two submissions racing, then a later retry.
        var raced = await Task.WhenAll(client.SendAsync(Request(), ct), client.SendAsync(Request(), ct));
        var retry = await client.SendAsync(Request(), ct);

        var ids = new List<string?>();
        foreach (var r in raced.Append(retry))
        {
            Assert.True(r.StatusCode is HttpStatusCode.Created or HttpStatusCode.OK, r.StatusCode.ToString());
            ids.Add((await r.JsonAsync()).GetProperty("orderId").GetString());
        }
        Assert.Single(ids.Distinct());
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal(1, await factory.WithDbAsync(db => db.Orders.CountAsync(o => o.IdempotencyKey == key, ct)));
    }

    [Fact]
    public async Task Upload_creates_responsive_sizes_and_keeps_a_private_original()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var bytes = await File.ReadAllBytesAsync(Path.Combine(AppContext.BaseDirectory, "Fixtures", "large-4000x3000.jpg"), ct);
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("image/jpeg");

        var url = (await (await admin.PostAsync("/api/v1/admin/uploads", new MultipartFormDataContent { { file, "file", "x.jpg" } }, ct)).JsonAsync()).GetProperty("url").GetString()!;
        var anon = factory.CreateClient();

        foreach (var width in new[] { 480, 960 })
        {
            var variant = await anon.GetAsync(url.Replace(".webp", $"-{width}.webp", StringComparison.Ordinal), ct);
            Assert.Equal(HttpStatusCode.OK, variant.StatusCode);
            using var bitmap = SkiaSharp.SKBitmap.Decode(await variant.Content.ReadAsByteArrayAsync(ct));
            Assert.Equal(width, bitmap.Width);
        }
        // The untouched original is stored privately and is not reachable over HTTP.
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync(url.Replace(".webp", ".jpg", StringComparison.Ordinal), ct)).StatusCode);
        Assert.True(File.Exists(Path.Combine(factory.OriginalsPath, Path.GetFileNameWithoutExtension(url) + ".jpg")));
    }
}
