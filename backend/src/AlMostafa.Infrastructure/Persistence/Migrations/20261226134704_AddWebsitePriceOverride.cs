using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AlMostafa.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddWebsitePriceOverride : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "website_price_per_meter",
                schema: "web",
                table: "fabrics",
                type: "decimal(12,2)",
                precision: 12,
                scale: 2,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "website_price_per_meter",
                schema: "web",
                table: "fabrics");
        }
    }
}
