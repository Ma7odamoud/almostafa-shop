using System.Net;
using System.Net.Http.Json;

namespace AlMostafa.IntegrationTests;

public class CatalogApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly SemaphoreSlim Gate = new(1, 1);

    /// <summary>The old website's fabrics, each linked once to a shop fabric (type = the old category).</summary>
    private async Task LinkLegacyAsync()
    {
        await Gate.WaitAsync(TestContext.Current.CancellationToken);
        try
        {
            var admin = await factory.CreateAdminClientAsync();
            var first = await (await admin.GetAsync("/api/v1/admin/fabrics/fab-001", TestContext.Current.CancellationToken)).JsonAsync();
            if (first.GetProperty("system").ValueKind != System.Text.Json.JsonValueKind.Null) return;
            var types = new Dictionary<string, string> { ["fab-001"] = "بدلة", ["fab-002"] = "جاكيت", ["fab-003"] = "بنطلون", ["fab-004"] = "معطف", ["fab-005"] = "بدلة", ["fab-006"] = "جاكيت" };
            foreach (var (id, type) in types)
            {
                var shopId = await factory.AddShopFabricAsync("قماش " + id, 100m, 25m, type, show: true);
                (await admin.PutAsJsonAsync($"/api/v1/admin/fabrics/{id}/link", new { systemFabricId = shopId }, TestContext.Current.CancellationToken)).EnsureSuccessStatusCode();
            }
        }
        finally
        {
            Gate.Release();
        }
    }

    private async Task<List<string?>> LegacyIdsAsync(string query)
    {
        await LinkLegacyAsync();
        await Gate.WaitAsync(TestContext.Current.CancellationToken);
        Gate.Release();
        var body = await (await factory.CreateClient().GetAsync("/api/v1/fabrics" + query, TestContext.Current.CancellationToken)).JsonAsync();
        return [.. body.GetProperty("items").EnumerateArray().Select(f => f.GetProperty("id").GetString()).Where(i => i!.StartsWith("fab-00", StringComparison.Ordinal))];
    }

    [Fact]
    public async Task Legacy_fabrics_are_imported_in_original_order_with_original_ids_and_shown_once_linked()
    {
        Assert.Equal(["fab-001", "fab-002", "fab-003", "fab-004", "fab-005", "fab-006"], await LegacyIdsAsync("?pageSize=100"));
        var body = await (await factory.CreateClient().GetAsync("/api/v1/fabrics/fab-001", TestContext.Current.CancellationToken)).JsonAsync();
        Assert.Equal("Navy Merino Wool", body.GetProperty("nameEn").GetString());
        Assert.Equal(100m, body.GetProperty("pricePerMeter").GetDecimal());
        Assert.Equal("بدلة", body.GetProperty("categoryLabel").GetProperty("ar").GetString());
    }

    [Fact]
    public async Task Unlinked_old_fabrics_stay_off_the_website()
    {
        var ct = TestContext.Current.CancellationToken;
        var admin = await factory.CreateAdminClientAsync();
        await LinkLegacyAsync();
        await Gate.WaitAsync(ct);
        try
        {
            var shopId = (await (await admin.GetAsync("/api/v1/admin/fabrics/fab-006", ct)).JsonAsync()).GetProperty("system").GetProperty("id").GetInt32();
            (await admin.PutAsJsonAsync("/api/v1/admin/fabrics/fab-006/link", new { systemFabricId = (int?)null }, ct)).EnsureSuccessStatusCode();
            try
            {
                var body = await (await factory.CreateClient().GetAsync("/api/v1/fabrics?pageSize=100", ct)).JsonAsync();
                Assert.DoesNotContain(body.GetProperty("items").EnumerateArray(), f => f.GetProperty("id").GetString() == "fab-006");
                Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().GetAsync("/api/v1/fabrics/fab-006", ct)).StatusCode);
            }
            finally
            {
                // The shop fabric is still on the website, so it may have got its own page meanwhile; linking gives it back.
                await factory.RunBackgroundAsync();
                (await admin.PutAsJsonAsync("/api/v1/admin/fabrics/fab-006/link", new { systemFabricId = shopId }, ct)).EnsureSuccessStatusCode();
                Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync($"/api/v1/admin/fabrics/sys-{shopId}", ct)).StatusCode);
            }
        }
        finally
        {
            Gate.Release();
        }
    }

    [Theory]
    [InlineData("?patterns=stripes", new[] { "fab-005" })]
    [InlineData("?materials=linen", new[] { "fab-003", "fab-005" })]
    [InlineData("?search=CASHMERE", new[] { "fab-004" })]
    [InlineData("?search=%D9%83%D8%AA%D8%A7%D9%86", new[] { "fab-003", "fab-005" })] // "كتان"
    [InlineData("?search=100%25", new string[0])] // LIKE wildcards are escaped
    public async Task Fabrics_can_be_filtered_and_searched(string query, string[] expected)
    {
        Assert.Equal(expected, await LegacyIdsAsync(query));
    }

    [Fact]
    public async Task Categories_are_the_shop_fabric_types()
    {
        await LinkLegacyAsync();
        var facets = await (await factory.CreateClient().GetAsync("/api/v1/fabrics/facets", TestContext.Current.CancellationToken)).JsonAsync();
        var jacket = facets.GetProperty("categories").EnumerateArray().Single(c => c.GetProperty("labelAr").GetString() == "جاكيت");
        Assert.StartsWith("type-", jacket.GetProperty("value").GetString(), StringComparison.Ordinal);

        Assert.Equal(["fab-002", "fab-006"], await LegacyIdsAsync("?categories=" + jacket.GetProperty("value").GetString()));
    }

    [Fact]
    public async Task Fabrics_are_paginated()
    {
        await LinkLegacyAsync();
        var body = await (await factory.CreateClient().GetAsync("/api/v1/fabrics?page=2&pageSize=4", TestContext.Current.CancellationToken)).JsonAsync();

        Assert.Equal(2, body.GetProperty("page").GetInt32());
        Assert.Equal(4, body.GetProperty("pageSize").GetInt32());
        Assert.True(body.GetProperty("totalCount").GetInt32() >= 6);
        Assert.True(body.GetProperty("totalPages").GetInt32() >= 2);
    }

    [Fact]
    public async Task Invalid_sort_returns_validation_problem()
    {
        var response = await factory.CreateClient().GetAsync("/api/v1/fabrics?sort=random", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("validation_failed", (await response.JsonAsync()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Facets_list_distinct_attributes()
    {
        await LinkLegacyAsync();
        var body = await (await factory.CreateClient().GetAsync("/api/v1/fabrics/facets", TestContext.Current.CancellationToken)).JsonAsync();
        var materials = body.GetProperty("materials").EnumerateArray().Select(m => m.GetProperty("value").GetString()).ToList();

        Assert.Contains("wool", materials);
        Assert.Equal(materials.Count, materials.Distinct().Count());
        var categories = body.GetProperty("categories").EnumerateArray().Select(c => c.GetProperty("value").GetString()).ToList();
        Assert.Equal(categories.Count, categories.Distinct().Count());
    }

    [Fact]
    public async Task Unknown_fabric_returns_problem_details_404()
    {
        var response = await factory.CreateClient().GetAsync("/api/v1/fabrics/does-not-exist", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("not_found", (await response.JsonAsync()).GetProperty("code").GetString());
    }
}
