using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MagazineAPInfrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RenameStorefrontOrderCustomerColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "CustomerPhone",
                table: "StorefrontOrders",
                newName: "Phone");

            migrationBuilder.RenameColumn(
                name: "CustomerName",
                table: "StorefrontOrders",
                newName: "Name");

            migrationBuilder.RenameColumn(
                name: "CustomerEmail",
                table: "StorefrontOrders",
                newName: "Email");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "Phone",
                table: "StorefrontOrders",
                newName: "CustomerPhone");

            migrationBuilder.RenameColumn(
                name: "Name",
                table: "StorefrontOrders",
                newName: "CustomerName");

            migrationBuilder.RenameColumn(
                name: "Email",
                table: "StorefrontOrders",
                newName: "CustomerEmail");
        }
    }
}
