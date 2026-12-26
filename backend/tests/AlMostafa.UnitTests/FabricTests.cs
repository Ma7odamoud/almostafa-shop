using AlMostafa.Domain.Catalog;
using AlMostafa.Domain.Common;

namespace AlMostafa.UnitTests;

public class FabricTests
{
    private static readonly DateTimeOffset Now = new(2026, 1, 1, 0, 0, 0, TimeSpan.Zero);

    internal static FabricDetails Details(
        string nameEn = "Navy Wool", string pattern = "plain", IReadOnlyList<FabricPhoto>? photos = null) =>
        new(new LocalizedText("صوف", nameEn), new LocalizedText("", ""),
            new FabricAttribute("Navy ", new LocalizedText("كحلي", "Navy")),
            new FabricAttribute("wool", new LocalizedText("صوف", "Wool")),
            pattern, photos ?? []);

    [Fact]
    public void Create_derives_pattern_labels_from_taxonomy()
    {
        var fabric = Fabric.Create("fab-1", Details(pattern: "CHECKS"), Now, systemFabricId: 7);

        Assert.Equal("checks", fabric.Pattern.Code);
        Assert.Equal("Checks", fabric.Pattern.Label.En);
        Assert.Equal("navy", fabric.Color.Code); // codes are trimmed + lower-cased
        Assert.Equal(7, fabric.SystemFabricId);
        Assert.Equal(Now, fabric.CreatedAt);
    }

    [Fact]
    public void Create_requires_a_name_in_at_least_one_language()
    {
        var details = Details() with { Name = new LocalizedText(" ", "") };

        var ex = Assert.Throws<DomainException>(() => Fabric.Create("fab-1", details, Now));
        Assert.Equal("name_required", ex.Code);
    }

    [Fact]
    public void Create_rejects_unknown_patterns()
    {
        var ex = Assert.Throws<DomainException>(() => Fabric.Create("fab-1", Details(pattern: "zigzag"), Now));
        Assert.Equal("invalid_pattern", ex.Code);
    }

    [Fact]
    public void Create_limits_number_of_photos()
    {
        var photos = Enumerable.Range(0, Fabric.MaxPhotos + 1).Select(i => new FabricPhoto($"/uploads/{i}.jpg", "")).ToList();
        var ex = Assert.Throws<DomainException>(() => Fabric.Create("fab-1", Details(photos: photos), Now));
        Assert.Equal("too_many_photos", ex.Code);
    }

    [Fact]
    public void LinkTo_links_and_unlinks_a_shop_fabric()
    {
        var fabric = Fabric.Create("fab-1", Details(), Now);
        fabric.LinkTo(12, Now.AddHours(1));
        Assert.Equal(12, fabric.SystemFabricId);
        Assert.Equal(Now.AddHours(1), fabric.UpdatedAt);
        fabric.LinkTo(null, Now.AddHours(2));
        Assert.Null(fabric.SystemFabricId);
        Assert.Throws<DomainException>(() => fabric.LinkTo(0, Now));
    }

    [Theory]
    [InlineData(1500, "available", null)]
    [InlineData(1000, "available", null)]
    [InlineData(999, "available", 9.99)]
    [InlineData(50, "available", 0.5)]
    [InlineData(0, "sold_out", null)]
    public void Customers_see_remaining_meters_only_below_ten(long availableCm, string status, double? remaining)
    {
        Assert.Equal(status, StockDisplay.Status(availableCm));
        Assert.Equal(remaining is null ? null : (decimal)remaining.Value, StockDisplay.Remaining(availableCm));
    }

    [Fact]
    public void A_shop_fabric_is_listed_only_when_shown_and_not_archived_and_prices_are_in_pounds()
    {
        Assert.True(new SystemFabric(1, "S", "n", 3, "صوف", 12550, 100, true, false).IsListed);
        Assert.False(new SystemFabric(1, "S", "n", 3, "صوف", 12550, 100, false, false).IsListed);
        Assert.False(new SystemFabric(1, "S", "n", 3, "صوف", 12550, 100, true, true).IsListed);
        var s = new SystemFabric(1, "S", "n", 3, "صوف", 12550, 100, true, false);
        Assert.Equal(125.5m, s.PricePerMeter);
        Assert.Equal("type-3", s.Category.Code);
        Assert.Equal(0m, new SystemFabric(2, "S", "n", null, null, null, 0, true, false).PricePerMeter);
        Assert.Equal("other", new SystemFabric(2, "S", "n", null, null, null, 0, true, false).Category.Code);
    }

    [Theory]
    [InlineData("/uploads/a.jpg", true)]
    [InlineData("/demo/fabric-draped-placeholder.svg", true)]
    [InlineData("https://evil.example/x.jpg", false)]
    [InlineData("//evil.example/x.jpg", false)]
    [InlineData("javascript:alert(1)", false)]
    [InlineData("/uploads/../../etc/passwd", false)]
    [InlineData("/uploads/a b.jpg", false)]
    public void FabricPhoto_only_accepts_site_relative_paths(string src, bool valid)
    {
        if (valid)
            Assert.Equal(src, new FabricPhoto(src, "alt").Src);
        else
            Assert.Throws<DomainException>(() => new FabricPhoto(src, "alt"));
    }

    [Fact]
    public void Specifications_are_optional_and_never_invented()
    {
        var fabric = Fabric.Create("fab-1", Details(), Now);

        Assert.Null(fabric.Specifications.WidthCm);
        Assert.Null(fabric.Specifications.WeightGsm);
        Assert.Null(fabric.Specifications.Season);
        Assert.True(fabric.Specifications.Composition.IsEmpty);
    }

    [Fact]
    public void Specifications_are_stored_when_entered()
    {
        var spec = new FabricSpecifications(new LocalizedText("١٠٠٪ صوف", "100% Wool"), 150m, 260, "Autumn-Winter", new LocalizedText("", "Dry clean"));
        var fabric = Fabric.Create("fab-1", Details() with { Specifications = spec }, Now);

        Assert.Equal(150m, fabric.Specifications.WidthCm);
        Assert.Equal(260, fabric.Specifications.WeightGsm);
        Assert.Equal("autumn-winter", fabric.Specifications.Season);
        Assert.Equal("100% Wool", fabric.Specifications.Composition.En);
    }

    [Theory]
    [InlineData(20, null, null, "invalid_width")]
    [InlineData(null, 5000, null, "invalid_weight")]
    [InlineData(null, null, "monsoon", "invalid_season")]
    public void Specifications_reject_implausible_values(int? width, int? weight, string? season, string code)
    {
        var ex = Assert.Throws<DomainException>(() => new FabricSpecifications(null, width, weight, season, null));
        Assert.Equal(code, ex.Code);
    }

    [Fact]
    public void Fabric_tracks_primary_photo_hover_photo_and_hover_swap_toggle()
    {
        var primary = new FabricPhoto("/uploads/primary.webp", "Primary");
        var hover = new FabricPhoto("/uploads/hover.webp", "Hover");
        var fabric = Fabric.Create("fab-hover", Details(photos: [primary]) with { HoverPhoto = hover, HoverSwapEnabled = true }, Now);

        Assert.Equal(primary, fabric.PrimaryPhoto);
        Assert.Equal(hover, fabric.HoverPhoto);
        Assert.True(fabric.HoverSwapEnabled);

        fabric.Update(Details(photos: [primary]) with { HoverPhoto = null, HoverSwapEnabled = false }, Now.AddMinutes(5));
        Assert.Equal(primary, fabric.PrimaryPhoto);
        Assert.Null(fabric.HoverPhoto);
        Assert.False(fabric.HoverSwapEnabled);
    }

    [Fact]
    public void Website_price_override_takes_precedence_and_clears_back_to_shop_price()
    {
        var system = new SystemFabric(1, "SKU-1", "Wool", 2, "صوف", 25000, 1000, true, false);
        var fabric = Fabric.Create("fab-price", Details(), Now, systemFabricId: 1);

        Assert.Null(fabric.WebsitePricePerMeter);
        Assert.Equal(250m, fabric.ResolvePricePerMeter(system));

        fabric.Update(Details() with { WebsitePricePerMeter = 319.995m }, Now.AddMinutes(1));
        Assert.Equal(320m, fabric.WebsitePricePerMeter);
        Assert.Equal(320m, fabric.ResolvePricePerMeter(system));

        fabric.Update(Details() with { WebsitePricePerMeter = 0m }, Now.AddMinutes(2));
        Assert.Equal(0m, fabric.WebsitePricePerMeter);
        Assert.Equal(0m, fabric.ResolvePricePerMeter(system));

        fabric.Update(Details() with { WebsitePricePerMeter = null }, Now.AddMinutes(3));
        Assert.Null(fabric.WebsitePricePerMeter);
        Assert.Equal(250m, fabric.ResolvePricePerMeter(system));
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(1_000_001)]
    public void Website_price_rejects_out_of_range_values(decimal invalidPrice)
    {
        var ex = Assert.Throws<DomainException>(() =>
            Fabric.Create("fab-bad-price", Details() with { WebsitePricePerMeter = invalidPrice }, Now));
        Assert.Equal("invalid_price", ex.Code);
    }
}
