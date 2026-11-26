using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyPlanner.DAL.Migrations
{
    /// <inheritdoc />
    public partial class AddRecurringPatterns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateOnly>(
                name: "EndDate",
                table: "RecurringTasks",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Kind",
                table: "RecurringTasks",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Weekly"); // quy tắc cũ đều là lặp theo tuần (sửa tay: EF tự sinh "")

            migrationBuilder.AddColumn<int>(
                name: "MonthDay",
                table: "RecurringTasks",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MonthWeek",
                table: "RecurringTasks",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Order",
                table: "RecurringTasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Sửa tay: đánh số Order cho quy tắc cũ theo ngày tạo của từng người dùng, giữ nguyên thứ tự đang thấy.
            migrationBuilder.Sql("""
                UPDATE "RecurringTasks" r SET "Order" = n.rn - 1
                FROM (SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "UserId" ORDER BY "CreatedAt") AS rn FROM "RecurringTasks") n
                WHERE r."Id" = n."Id";
                """);
        }


        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EndDate",
                table: "RecurringTasks");

            migrationBuilder.DropColumn(
                name: "Kind",
                table: "RecurringTasks");

            migrationBuilder.DropColumn(
                name: "MonthDay",
                table: "RecurringTasks");

            migrationBuilder.DropColumn(
                name: "MonthWeek",
                table: "RecurringTasks");

            migrationBuilder.DropColumn(
                name: "Order",
                table: "RecurringTasks");
        }
    }
}
