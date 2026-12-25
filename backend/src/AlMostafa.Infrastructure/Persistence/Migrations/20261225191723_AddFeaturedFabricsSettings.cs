using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AlMostafa.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddFeaturedFabricsSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "featured_fabrics_settings",
                schema: "web",
                columns: table => new
                {
                    id = table.Column<int>(type: "int", nullable: false),
                    slot1fabric_id = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    slot2fabric_id = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    slot3fabric_id = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    last_manual_update_at = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    updated_at = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_featured_fabrics_settings", x => x.id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "featured_fabrics_settings",
                schema: "web");
        }
    }
}
