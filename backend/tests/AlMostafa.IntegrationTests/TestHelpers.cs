using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace AlMostafa.IntegrationTests;

internal static class TestHelpers
{
    public static HttpClient CreateCookieClient(this ApiFactory factory) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true, AllowAutoRedirect = false });

    /// <summary>Signs in as the seeded admin and attaches the antiforgery header for later requests.</summary>
    public static async Task<HttpClient> CreateAdminClientAsync(this ApiFactory factory)
    {
        var client = factory.CreateCookieClient();
        var login = await client.PostAsJsonAsync("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword });
        login.EnsureSuccessStatusCode();
        var csrf = await client.GetFromJsonAsync<JsonElement>("/api/v1/auth/csrf");
        client.DefaultRequestHeaders.Add("X-XSRF-TOKEN", csrf.GetProperty("token").GetString());
        return client;
    }

    public static async Task<JsonElement> JsonAsync(this HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    /// <summary>What the website admin edits (display only).</summary>
    public static object Display(string nameEn = "Integration Silk", string nameAr = "حرير", string color = "ivory", string material = "silk", string pattern = "plain") => new
    {
        nameAr,
        nameEn,
        descriptionAr = "",
        descriptionEn = "Smooth",
        color,
        colorLabel = new { ar = "لون", en = color },
        material,
        materialLabel = new { ar = "خامة", en = material },
        pattern,
        photos = new[] { new { src = "/uploads/x.jpg", alt = "x" } },
    };

    public static object DisplayWithSpecs(string nameEn) => new
    {
        nameAr = "حرير",
        nameEn,
        color = "ivory",
        colorLabel = new { ar = "عاجي", en = "Ivory" },
        material = "silk",
        materialLabel = new { ar = "حرير", en = "Silk" },
        pattern = "plain",
        photos = Array.Empty<object>(),
        compositionEn = "100% Silk",
        widthCm = 150,
        weightGsm = 240,
        season = "autumn-winter",
        careEn = "Dry clean only",
    };

    /// <summary>A shop fabric on the website, presented with <see cref="Display"/>; returns its website id.</summary>
    public static async Task<string> PresentedFabricAsync(this ApiFactory factory, HttpClient admin, string nameEn, decimal? price = 50m, decimal meters = 20m,
        string? type = null, string color = "ivory", string material = "silk", string nameAr = "حرير")
    {
        var id = await factory.ListedFabricAsync(nameEn, price, meters, type);
        (await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{id}/display", Display(nameEn, nameAr, color, material), TestContext.Current.CancellationToken)).EnsureSuccessStatusCode();
        return id;
    }
}
