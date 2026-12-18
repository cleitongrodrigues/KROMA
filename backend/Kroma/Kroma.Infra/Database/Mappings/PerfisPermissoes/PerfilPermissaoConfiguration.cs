using Kroma.Domain.Entities.PerfisPermissoes;
using Kroma.Domain.Entities.PerfisAcesso;
using Kroma.Domain.Entities.Permissoes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kroma.Infra.Database.Mappings.PerfisPermissoes
{
    public class PerfilPermissaoConfiguration : IEntityTypeConfiguration<PerfilPermissao>
    {
        public void Configure(EntityTypeBuilder<PerfilPermissao> builder)
        {
            builder.ToTable("PERFIS_PERMISSOES");

            builder.HasKey(pp => new { pp.PerfilAcessoId, pp.PermissaoId });
            
            builder.Property(pp => pp.PerfilAcessoId)
                   .HasColumnName("ID_PERFIL")
                   .IsRequired();

            builder.Property(pp => pp.PermissaoId)
                   .HasColumnName("ID_PERMISSAO")
                   .IsRequired();

            builder.HasOne<PerfilAcesso>()
                   .WithMany()
                   .HasForeignKey(pp => pp.PerfilAcessoId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne<Permissao>()
                   .WithMany()
                   .HasForeignKey(pp => pp.PermissaoId)
                   .OnDelete(DeleteBehavior.Cascade);
        }

    }
}
