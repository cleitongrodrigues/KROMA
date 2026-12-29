using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Kroma.Infra.Database.Migrations
{
    /// <inheritdoc />
    public partial class CriarEmpresasUsuarios : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EMPRESAS",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    NomeEmpresa = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    ID_Plano = table.Column<int>(type: "integer", nullable: false),
                    CodigoStatus = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    DataFimTeste = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DataVencimento = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    SN_Ativo = table.Column<string>(type: "char(1)", maxLength: 1, nullable: false, defaultValue: "S"),
                    DataCriacao = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DataAlteracao = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EMPRESAS", x => x.Id);
                    table.CheckConstraint("CK_EMPRESAS_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
                    table.ForeignKey(
                        name: "FK_EMPRESAS_PLANOS_ID_Plano",
                        column: x => x.ID_Plano,
                        principalTable: "PLANOS",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "USUARIOS",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ID_Empresa = table.Column<int>(type: "integer", nullable: false),
                    ID_PerfilAcesso = table.Column<int>(type: "integer", nullable: false),
                    NomeUsuario = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Email = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    SenhaHash = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    CodigoIniciais = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    NomeCargo = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    ID_CodigoGithub = table.Column<string>(type: "text", nullable: true),
                    NomeGithub = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    TokenGithub = table.Column<string>(type: "text", nullable: true),
                    UrlFoto = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    SN_Ativo = table.Column<string>(type: "char(1)", maxLength: 1, nullable: false, defaultValue: "S"),
                    DataCriacao = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DataAlteracao = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_USUARIOS", x => x.Id);
                    table.CheckConstraint("CK_USUARIOS_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
                    table.ForeignKey(
                        name: "FK_USUARIOS_EMPRESAS_ID_Empresa",
                        column: x => x.ID_Empresa,
                        principalTable: "EMPRESAS",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_USUARIOS_PERFIS_ACESSO_ID_PerfilAcesso",
                        column: x => x.ID_PerfilAcesso,
                        principalTable: "PERFIS_ACESSO",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EMPRESAS_ID_Plano",
                table: "EMPRESAS",
                column: "ID_Plano");

            migrationBuilder.CreateIndex(
                name: "IX_USUARIOS_Email",
                table: "USUARIOS",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_USUARIOS_ID_CodigoGithub",
                table: "USUARIOS",
                column: "ID_CodigoGithub",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_USUARIOS_ID_Empresa",
                table: "USUARIOS",
                column: "ID_Empresa");

            migrationBuilder.CreateIndex(
                name: "IX_USUARIOS_ID_PerfilAcesso",
                table: "USUARIOS",
                column: "ID_PerfilAcesso");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "USUARIOS");

            migrationBuilder.DropTable(
                name: "EMPRESAS");
        }
    }
}
