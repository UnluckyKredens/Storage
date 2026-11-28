using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MagazineAPInfrastructure.Migrations
{
    public partial class UnitAllowsFraction : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "AllowsFraction",
                table: "UnitsOfMeasure",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("UPDATE UnitsOfMeasure SET AllowsFraction = 1 WHERE LOWER(Symbol) IN ('kg', 'g', 't', 'm', 'mb', 'cm', 'mm', 'l', 'ml', 'm2', 'm3')");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AllowsFraction",
                table: "UnitsOfMeasure");
        }
    }
}
