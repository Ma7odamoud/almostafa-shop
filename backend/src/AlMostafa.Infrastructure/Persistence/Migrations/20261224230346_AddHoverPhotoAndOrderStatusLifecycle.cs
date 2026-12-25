using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AlMostafa.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddHoverPhotoAndOrderStatusLifecycle : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "updated_at",
                schema: "web",
                table: "orders",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "hover_photo_alt",
                schema: "web",
                table: "fabrics",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "hover_photo_src",
                schema: "web",
                table: "fabrics",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "hover_swap_enabled",
                schema: "web",
                table: "fabrics",
                type: "bit",
                nullable: false,
                defaultValue: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "updated_at",
                schema: "web",
                table: "orders");

            migrationBuilder.DropColumn(
                name: "hover_photo_alt",
                schema: "web",
                table: "fabrics");

            migrationBuilder.DropColumn(
                name: "hover_photo_src",
                schema: "web",
                table: "fabrics");

            migrationBuilder.DropColumn(
                name: "hover_swap_enabled",
                schema: "web",
                table: "fabrics");
        }
    }
}
