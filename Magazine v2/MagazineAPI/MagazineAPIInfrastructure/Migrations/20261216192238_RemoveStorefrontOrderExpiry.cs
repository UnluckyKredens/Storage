using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MagazineAPInfrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemoveStorefrontOrderExpiry : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StorefrontOrders_Status_ExpiresOnUtc",
                table: "StorefrontOrders");

            migrationBuilder.DropColumn(
                name: "ExpiresOnUtc",
                table: "StorefrontOrders");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "ExpiresOnUtc",
                table: "StorefrontOrders",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.CreateIndex(
                name: "IX_StorefrontOrders_Status_ExpiresOnUtc",
                table: "StorefrontOrders",
                columns: new[] { "Status", "ExpiresOnUtc" });
        }
    }
}
