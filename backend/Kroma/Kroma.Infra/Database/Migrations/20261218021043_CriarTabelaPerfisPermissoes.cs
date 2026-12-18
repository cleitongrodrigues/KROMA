using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Kroma.Infra.Database.Migrations
{
    /// <inheritdoc />
    public partial class CriarTabelaPerfisPermissoes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PERFIS_PERMISSOES",
                columns: table => new
                {
                    ID_PERFIL = table.Column<int>(type: "integer", nullable: false),
                    ID_PERMISSAO = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PERFIS_PERMISSOES", x => new { x.ID_PERFIL, x.ID_PERMISSAO });
                    table.ForeignKey(
                        name: "FK_PERFIS_PERMISSOES_PERFIS_ACESSO_ID_PERFIL",
                        column: x => x.ID_PERFIL,
                        principalTable: "PERFIS_ACESSO",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PERFIS_PERMISSOES_PERMISSOES_ID_PERMISSAO",
                        column: x => x.ID_PERMISSAO,
                        principalTable: "PERMISSOES",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PERFIS_PERMISSOES_ID_PERMISSAO",
                table: "PERFIS_PERMISSOES",
                column: "ID_PERMISSAO");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PERFIS_PERMISSOES");
        }
    }
}
