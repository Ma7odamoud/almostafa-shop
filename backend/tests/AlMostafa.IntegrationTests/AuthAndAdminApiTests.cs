using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using SkiaSharp;

namespace AlMostafa.IntegrationTests;

public class AuthAndAdminApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Login_sets_a_strict_httponly_session_cookie()
    {
        var response = await factory.CreateCookieClient().PostAsJsonAsync("/api/v1/auth/login",
            new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), c => c.StartsWith("almostafa_session=", StringComparison.Ordinal));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", cookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Wrong_password_is_rejected_with_generic_error()
    {
        var response = await factory.CreateCookieClient().PostAsJsonAsync("/api/v1/auth/login",
            new { email = ApiFactory.AdminEmail, password = "definitely-wrong" }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("invalid_credentials", (await response.JsonAsync()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Admin_password_is_stored_hashed()
    {
        var hash = await factory.WithDbAsync(db => Task.FromResult(db.Users.Single().PasswordHash));
        Assert.NotNull(hash);
        Assert.DoesNotContain(ApiFactory.AdminPassword, hash, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("GET", "/api/v1/admin/fabrics")]
    [InlineData("GET", "/api/v1/admin/orders")]
    [InlineData("PUT", "/api/v1/admin/fabrics/fab-001/display")]
    [InlineData("GET", "/api/v1/admin/back-in-stock")]
    [InlineData("DELETE", "/api/v1/admin/fabrics/fab-001")]
    [InlineData("GET", "/api/v1/auth/me")]
    public async Task Admin_endpoints_require_authentication(string method, string url)
    {
        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(new HttpMethod(method), url), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task State_changing_admin_requests_require_csrf_token()
    {
        var ct = TestContext.Current.CancellationToken;
        var client = factory.CreateCookieClient();
        await client.PostAsJsonAsync("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword }, ct);

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/v1/admin/fabrics", ct)).StatusCode);
        var response = await client.PutAsJsonAsync("/api/v1/admin/fabrics/fab-001/display", TestHelpers.Display(), ct);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("invalid_csrf_token", (await response.JsonAsync()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Admin_edits_only_how_a_shop_fabric_is_presented()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var anonymous = factory.CreateClient();

        // The owner puts a shop fabric on the website: it appears with the shop's name, price and type.
        var shopId = await factory.AddShopFabricAsync("صوف كحلي", 120m, 30m, "صوف");
        var list = await (await admin.GetAsync("/api/v1/admin/fabrics?search=" + Uri.EscapeDataString("صوف كحلي"), ct)).JsonAsync();
        var id = list.GetProperty("items")[0].GetProperty("id").GetString()!;
        Assert.Equal($"sys-{shopId}", id);
        var item = await (await anonymous.GetAsync($"/api/v1/fabrics/{id}?t={Guid.NewGuid():N}", ct)).JsonAsync();
        Assert.Equal("صوف كحلي", item.GetProperty("nameAr").GetString());
        Assert.Equal(120m, item.GetProperty("pricePerMeter").GetDecimal());
        Assert.Equal("صوف", item.GetProperty("categoryLabel").GetProperty("ar").GetString());

        var updated = await (await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{id}/display", TestHelpers.DisplayWithSpecs("Renamed"), ct)).JsonAsync();
        Assert.Equal(150m, updated.GetProperty("widthCm").GetDecimal());
        Assert.Equal(120m, updated.GetProperty("system").GetProperty("pricePerMeter").GetDecimal());
        Assert.Equal(30m, updated.GetProperty("system").GetProperty("availableMeters").GetDecimal());
        var shown = await (await anonymous.GetAsync($"/api/v1/fabrics/{id}?t={Guid.NewGuid():N}", ct)).JsonAsync();
        Assert.Equal("Renamed", shown.GetProperty("nameEn").GetString());
        Assert.Equal("Autumn / Winter", shown.GetProperty("seasonLabel").GetProperty("en").GetString());

        // A fabric on the website cannot be deleted from the website; once hidden in the shop it can.
        Assert.Equal(HttpStatusCode.Conflict, (await admin.DeleteAsync($"/api/v1/admin/fabrics/{id}", ct)).StatusCode);
        await factory.SetShopFabricAsync(shopId, show: false);
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync($"/api/v1/fabrics/{id}?t={Guid.NewGuid():N}", ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/v1/admin/fabrics/{id}", ct)).StatusCode);
    }

    [Fact]
    public async Task Linking_lists_shop_fabrics_and_refuses_a_second_link()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var shopId = await factory.AddShopFabricAsync("كتان للربط", 80m, 10m, show: false);

        var shop = await (await admin.GetAsync("/api/v1/admin/system-fabrics?search=" + Uri.EscapeDataString("للربط"), ct)).JsonAsync();
        Assert.Equal(shopId, shop[0].GetProperty("id").GetInt32());
        Assert.Equal(System.Text.Json.JsonValueKind.Null, shop[0].GetProperty("linkedFabricId").ValueKind);

        (await admin.PutAsJsonAsync("/api/v1/admin/fabrics/fab-003/link", new { systemFabricId = shopId }, ct)).EnsureSuccessStatusCode();
        var second = await admin.PutAsJsonAsync("/api/v1/admin/fabrics/fab-004/link", new { systemFabricId = shopId }, ct);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        Assert.Equal("already_linked", (await second.JsonAsync()).GetProperty("code").GetString());
        shop = await (await admin.GetAsync("/api/v1/admin/system-fabrics?search=" + Uri.EscapeDataString("للربط"), ct)).JsonAsync();
        Assert.Equal("fab-003", shop[0].GetProperty("linkedFabricId").GetString());
    }

    [Fact]
    public async Task Fabric_validation_errors_are_reported_per_field()
    {
        var admin = await factory.CreateAdminClientAsync();
        var response = await admin.PutAsJsonAsync("/api/v1/admin/fabrics/fab-002/display",
            new { pattern = "zigzag", widthCm = 5, photos = new[] { new { src = "https://evil/x.jpg", alt = "" } } },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.JsonAsync()).GetProperty("errors");
        Assert.True(errors.TryGetProperty("pattern", out _));
        Assert.True(errors.TryGetProperty("widthCm", out _));
        Assert.True(errors.TryGetProperty("name", out _));
        Assert.True(errors.TryGetProperty("photos[0].src", out _));
    }

    [Fact]
    public async Task Upload_rotates_upright_and_strips_location_metadata()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var original = await File.ReadAllBytesAsync(Path.Combine(AppContext.BaseDirectory, "Fixtures", "rotated-with-gps.jpg"), ct);

        var response = await admin.PostAsync("/api/v1/admin/uploads", Multipart(original, "IMG_0001.jpg", "image/jpeg"), ct);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var url = (await response.JsonAsync()).GetProperty("url").GetString()!;
        Assert.Matches("^/uploads/[0-9a-f]{32}\\.webp$", url);

        var served = await factory.CreateClient().GetAsync(url, ct);
        Assert.Equal(HttpStatusCode.OK, served.StatusCode);
        Assert.Equal("image/webp", served.Content.Headers.ContentType?.MediaType);
        var bytes = await served.Content.ReadAsByteArrayAsync(ct);

        using var bitmap = SKBitmap.Decode(bytes);
        // Stored 400x200 with "rotate 90° clockwise": upright it is 200x400, red on top, blue at the bottom.
        Assert.Equal(200, bitmap.Width);
        Assert.Equal(400, bitmap.Height);
        Assert.True(bitmap.GetPixel(100, 50).Red > 150 && bitmap.GetPixel(100, 50).Blue < 100, "top should be red");
        Assert.True(bitmap.GetPixel(100, 350).Blue > 150 && bitmap.GetPixel(100, 350).Red < 100, "bottom should be blue");

        // No EXIF block survives (it held the GPS position and the camera make).
        Assert.DoesNotContain("Exif", System.Text.Encoding.ASCII.GetString(bytes), StringComparison.Ordinal);
        Assert.DoesNotContain("TestPhoneMaker", System.Text.Encoding.ASCII.GetString(bytes), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Upload_scales_large_photos_down_for_the_web()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var original = await File.ReadAllBytesAsync(Path.Combine(AppContext.BaseDirectory, "Fixtures", "large-4000x3000.jpg"), ct);

        var response = await admin.PostAsync("/api/v1/admin/uploads", Multipart(original, "big.jpg", "image/jpeg"), ct);
        var url = (await response.JsonAsync()).GetProperty("url").GetString()!;
        using var bitmap = SKBitmap.Decode(await factory.CreateClient().GetByteArrayAsync(url, ct));

        Assert.Equal(2000, bitmap.Width);
        Assert.Equal(1500, bitmap.Height);
    }

    [Fact]
    public async Task Upload_rejects_iphone_heic_with_guidance()
    {
        byte[] heic = [0, 0, 0, 0x18, (byte)'f', (byte)'t', (byte)'y', (byte)'p', (byte)'h', (byte)'e', (byte)'i', (byte)'c', 0, 0, 0, 0];
        var admin = await factory.CreateAdminClientAsync();
        var response = await admin.PostAsync("/api/v1/admin/uploads", Multipart(heic, "IMG_0002.HEIC", "image/heic"), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, response.StatusCode);
        Assert.Contains("Most Compatible", (await response.JsonAsync()).GetProperty("detail").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Upload_rejects_a_corrupt_image_that_only_looks_like_a_png()
    {
        byte[] fake = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4];
        var admin = await factory.CreateAdminClientAsync();
        var response = await admin.PostAsync("/api/v1/admin/uploads", Multipart(fake, "x.png", "image/png"), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, response.StatusCode);
    }

    [Fact]
    public async Task Upload_rejects_files_that_are_not_images_regardless_of_declared_type()
    {
        var admin = await factory.CreateAdminClientAsync();
        var response = await admin.PostAsync("/api/v1/admin/uploads",
            Multipart("<svg onload=alert(1)>"u8.ToArray(), "x.png", "image/png"), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, response.StatusCode);
    }

    [Fact]
    public async Task Logout_ends_the_session()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync("/api/v1/auth/me", ct)).StatusCode);

        await admin.PostAsync("/api/v1/auth/logout", null, ct);

        Assert.Equal(HttpStatusCode.Unauthorized, (await admin.GetAsync("/api/v1/auth/me", ct)).StatusCode);
    }

    [Fact]
    public async Task Admin_can_list_orders_newest_first()
    {
        var ct = TestContext.Current.CancellationToken;
        var anonymous = factory.CreateClient();
        var id = await factory.ListedFabricAsync("Orders list fabric");
        foreach (var name in new[] { "First", "Second" })
            (await anonymous.PostAsJsonAsync("/api/v1/orders", new { items = new[] { new { fabricId = id, meters = 1m } }, name, phone = "01112345678", governorate = "cairo", area = "Maadi", address = "x", paymentMethod = "cod" }, ct)).EnsureSuccessStatusCode();

        var admin = await factory.CreateAdminClientAsync();
        var body = await (await admin.GetAsync("/api/v1/admin/orders", ct)).JsonAsync();
        var names = body.GetProperty("items").EnumerateArray().Select(o => o.GetProperty("name").GetString()).ToList();

        Assert.True(names.IndexOf("Second") < names.IndexOf("First"));
        Assert.Equal("pending", body.GetProperty("items")[0].GetProperty("status").GetString());
        Assert.Equal("Pending", body.GetProperty("items")[0].GetProperty("statusLabel").GetProperty("en").GetString());
        Assert.Equal("+201112345678", body.GetProperty("items")[0].GetProperty("phone").GetString());
        Assert.Equal("Cairo", body.GetProperty("items")[0].GetProperty("governorateLabel").GetProperty("en").GetString());
    }

    [Fact]
    public async Task Admin_can_update_order_status_and_invalid_status_is_rejected()
    {
        var ct = TestContext.Current.CancellationToken;
        var anonymous = factory.CreateClient();
        var fabricId = await factory.ListedFabricAsync("Status update fabric");
        var placed = await (await anonymous.PostAsJsonAsync("/api/v1/orders",
            new { items = new[] { new { fabricId, meters = 2m } }, name = "Omar", phone = "01012345678", governorate = "giza", area = "Dokki", address = "10 Nile St", paymentMethod = "cod" }, ct)).JsonAsync();
        var orderId = placed.GetProperty("orderId").GetString()!;

        var admin = await factory.CreateAdminClientAsync();
        var updatedResp = await admin.PutAsJsonAsync($"/api/v1/admin/orders/{orderId}/status", new { status = "out_for_delivery" }, ct);
        Assert.Equal(HttpStatusCode.OK, updatedResp.StatusCode);
        var updated = await updatedResp.JsonAsync();
        Assert.Equal("out_for_delivery", updated.GetProperty("status").GetString());
        Assert.Equal("Out for delivery", updated.GetProperty("statusLabel").GetProperty("en").GetString());
        Assert.Equal("خرج للتوصيل", updated.GetProperty("statusLabel").GetProperty("ar").GetString());
        Assert.NotEqual(System.Text.Json.JsonValueKind.Null, updated.GetProperty("updatedAt").ValueKind);

        var invalid = await admin.PutAsJsonAsync($"/api/v1/admin/orders/{orderId}/status", new { status = "not_a_real_status" }, ct);
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);

        var missing = await admin.PutAsJsonAsync("/api/v1/admin/orders/order-does-not-exist/status", new { status = "confirmed" }, ct);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Admin_can_set_primary_photo_hover_photo_and_hover_swap_toggle()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var anonymous = factory.CreateClient();
        var fabricId = await factory.ListedFabricAsync("Hover swap fabric");

        var payload = new
        {
            nameAr = "قماش للتبديل",
            nameEn = "Hover Swap Fabric",
            descriptionAr = "",
            descriptionEn = "",
            color = "navy",
            colorLabel = new { ar = "كحلي", en = "Navy" },
            material = "wool",
            materialLabel = new { ar = "صوف", en = "Wool" },
            pattern = "plain",
            photos = new[] { new { src = "/uploads/primary.webp", alt = "Primary" }, new { src = "/uploads/gallery.webp", alt = "Gallery" } },
            primaryPhoto = new { src = "/uploads/primary.webp", alt = "Primary" },
            hoverPhoto = new { src = "/uploads/hover.webp", alt = "Hover" },
            hoverSwapEnabled = true,
        };

        var updated = await (await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{fabricId}/display", payload, ct)).JsonAsync();
        Assert.Equal("/uploads/primary.webp", updated.GetProperty("primaryPhoto").GetProperty("src").GetString());
        Assert.Equal("/uploads/hover.webp", updated.GetProperty("hoverPhoto").GetProperty("src").GetString());
        Assert.True(updated.GetProperty("hoverSwapEnabled").GetBoolean());

        var publicItem = await (await anonymous.GetAsync($"/api/v1/fabrics/{fabricId}?t={Guid.NewGuid():N}", ct)).JsonAsync();
        Assert.Equal("/uploads/primary.webp", publicItem.GetProperty("primaryPhoto").GetProperty("src").GetString());
        Assert.Equal("/uploads/hover.webp", publicItem.GetProperty("hoverPhoto").GetProperty("src").GetString());
        Assert.True(publicItem.GetProperty("hoverSwapEnabled").GetBoolean());
    }

    [Fact]
    public async Task Admin_can_override_website_price_and_reset_to_shop_price()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        var anonymous = factory.CreateClient();
        var fabricId = await factory.PresentedFabricAsync(admin, "Price Override Silk", price: 150m, meters: 25m);

        var overridePayload = new
        {
            nameAr = "حرير بسعر مخصص",
            nameEn = "Price Override Silk",
            descriptionAr = "",
            descriptionEn = "Smooth",
            color = "ivory",
            colorLabel = new { ar = "عاجي", en = "Ivory" },
            material = "silk",
            materialLabel = new { ar = "حرير", en = "Silk" },
            pattern = "plain",
            photos = Array.Empty<object>(),
            websitePricePerMeter = 275.5m,
        };

        var updated = await (await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{fabricId}/display", overridePayload, ct)).JsonAsync();
        Assert.Equal(275.5m, updated.GetProperty("websitePricePerMeter").GetDecimal());
        Assert.Equal(275.5m, updated.GetProperty("effectivePricePerMeter").GetDecimal());
        Assert.Equal(150m, updated.GetProperty("system").GetProperty("pricePerMeter").GetDecimal());

        var publicItem = await (await anonymous.GetAsync($"/api/v1/fabrics/{fabricId}?t={Guid.NewGuid():N}", ct)).JsonAsync();
        Assert.Equal(275.5m, publicItem.GetProperty("pricePerMeter").GetDecimal());

        var orderResponse = await anonymous.PostAsJsonAsync("/api/v1/orders", new
        {
            name = "Test Buyer",
            phone = "01012345678",
            governorate = "cairo",
            area = "Zamalek",
            address = "10 Nile St",
            paymentMethod = "cod",
            items = new[] { new { fabricId, meters = 2m } },
        }, ct);
        orderResponse.EnsureSuccessStatusCode();
        var order = await orderResponse.JsonAsync();
        Assert.Equal(551m, order.GetProperty("total").GetDecimal());

        // Clearing websitePricePerMeter reverts to the shop system price.
        var resetPayload = new
        {
            nameAr = "حرير بسعر مخصص",
            nameEn = "Price Override Silk",
            descriptionAr = "",
            descriptionEn = "Smooth",
            color = "ivory",
            colorLabel = new { ar = "عاجي", en = "Ivory" },
            material = "silk",
            materialLabel = new { ar = "حرير", en = "Silk" },
            pattern = "plain",
            photos = Array.Empty<object>(),
            websitePricePerMeter = (decimal?)null,
        };
        var reset = await (await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{fabricId}/display", resetPayload, ct)).JsonAsync();
        Assert.Equal(System.Text.Json.JsonValueKind.Null, reset.GetProperty("websitePricePerMeter").ValueKind);
        Assert.Equal(150m, reset.GetProperty("effectivePricePerMeter").GetDecimal());

        var publicAfterReset = await (await anonymous.GetAsync($"/api/v1/fabrics/{fabricId}?t={Guid.NewGuid():N}", ct)).JsonAsync();
        Assert.Equal(150m, publicAfterReset.GetProperty("pricePerMeter").GetDecimal());
    }

    [Fact]
    public async Task Security_headers_are_present()
    {
        var response = await factory.CreateClient().GetAsync("/api/v1/fabrics", TestContext.Current.CancellationToken);
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
    }

    private static MultipartFormDataContent Multipart(byte[] bytes, string fileName, string contentType)
    {
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return new MultipartFormDataContent { { file, "file", fileName } };
    }
}

public class RateLimitTests(StrictLoginLimitFactory factory) : IClassFixture<StrictLoginLimitFactory>
{
    [Fact]
    public async Task Login_is_rate_limited()
    {
        var client = factory.CreateClient();
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 3; i++)
            statuses.Add((await client.PostAsJsonAsync("/api/v1/auth/login", new { email = "x@y.z", password = "wrong-password" }, TestContext.Current.CancellationToken)).StatusCode);

        Assert.Equal([HttpStatusCode.Unauthorized, HttpStatusCode.Unauthorized, HttpStatusCode.TooManyRequests], statuses);
    }
}
