using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Entities.PerfisAcesso;
using Kroma.Domain.Entities.Permissoes;
using Kroma.Domain.Entities.Planos;
using Kroma.Domain.Entities.PerfisPermissoes;
using Kroma.Domain.Entities.RefreshTokens;
using Kroma.Domain.Entities.Usuarios;
using Microsoft.EntityFrameworkCore;

namespace Kroma.Infra.Database.Conexao
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            configurationBuilder
                .Properties<bool>()
                .HaveConversion<SimNaoConverter>()
                .HaveColumnType("char(1)")
                .HaveMaxLength(1);
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        }

        public DbSet<Plano> Planos => Set<Plano>();
        public DbSet<PerfilAcesso> PerfisAcesso => Set<PerfilAcesso>();
        public DbSet<Permissao> Permissao => Set<Permissao>();
        public DbSet<PerfilPermissao> PerfisPermissoes => Set<PerfilPermissao>();
        public DbSet<Empresa> Empresas => Set<Empresa>();
        public DbSet<Usuario> Usuarios => Set<Usuario>();
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    }
}
