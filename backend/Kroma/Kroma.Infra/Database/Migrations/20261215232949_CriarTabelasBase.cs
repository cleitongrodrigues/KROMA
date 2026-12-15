using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Kroma.Infra.Database.Migrations
{
    /// <inheritdoc />
    public partial class CriarTabelasBase : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PERFIS_ACESSO",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CodigoPerfil = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    NomePerfil = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    DescricaoPerfil = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    SN_Sistema = table.Column<string>(type: "char(1)", maxLength: 1, nullable: false, defaultValue: "N"),
                    SN_Ativo = table.Column<string>(type: "char(1)", maxLength: 1, nullable: false, defaultValue: "S"),
                    DataCriacao = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DataAlteracao = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PERFIS_ACESSO", x => x.Id);
                    table.CheckConstraint("CK_PERFIS_ACESSO_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
                    table.CheckConstraint("CK_PERFIS_ACESSO_SN_Sistema", "\"SN_Sistema\" IN ('S', 'N')");
                });

            migrationBuilder.CreateTable(
                name: "PERMISSOES",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CodigoPermissao = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    NomePermissao = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    NomeModulo = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    DataCriacao = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DataAlteracao = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PERMISSOES", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "PLANOS",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CodigoPlano = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    NomePlano = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    ValorMensalidade = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    TotalLimiteUsuarios = table.Column<int>(type: "integer", nullable: false),
                    TotalLimiteProjetos = table.Column<int>(type: "integer", nullable: false),
                    SN_Ativo = table.Column<string>(type: "char(1)", maxLength: 1, nullable: false, defaultValue: "S"),
                    DataCriacao = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DataAlteracao = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PLANOS", x => x.Id);
                    table.CheckConstraint("CK_PLANOS_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
                });

            migrationBuilder.CreateIndex(
                name: "IX_PERFIS_ACESSO_CodigoPerfil",
                table: "PERFIS_ACESSO",
                column: "CodigoPerfil",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PERMISSOES_CodigoPermissao",
                table: "PERMISSOES",
                column: "CodigoPermissao",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PLANOS_CodigoPlano",
                table: "PLANOS",
                column: "CodigoPlano",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PERFIS_ACESSO");

            migrationBuilder.DropTable(
                name: "PERMISSOES");

            migrationBuilder.DropTable(
                name: "PLANOS");
        }
    }
}
