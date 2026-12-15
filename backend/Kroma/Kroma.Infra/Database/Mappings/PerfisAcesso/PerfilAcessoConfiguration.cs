using Kroma.Domain.Entities.PerfisAcesso;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Database.Mappings.PerfisAcesso
{
    public class PerfilAcessoConfiguration : IEntityTypeConfiguration<PerfilAcesso>
    {
        public void Configure(EntityTypeBuilder<PerfilAcesso> builder)
        {
            builder.ToTable("PERFIS_ACESSO", t =>
            {
                t.HasCheckConstraint("CK_PERFIS_ACESSO_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
                t.HasCheckConstraint("CK_PERFIS_ACESSO_SN_Sistema", "\"SN_Sistema\" IN ('S', 'N')");
            });

            builder.HasKey(p => p.Id);

            builder.Property(p => p.CodigoPerfil)
                   .IsRequired()
                   .HasMaxLength(30);

            builder.HasIndex(p => p.CodigoPerfil)
                   .IsUnique(); 

            builder.Property(p => p.NomePerfil)
                   .IsRequired()
                   .HasMaxLength(80);

            builder.Property(p => p.DescricaoPerfil)
                   .HasMaxLength(255);

            builder.Property(p => p.SN_Ativo)
                   .HasColumnName("SN_Ativo")
                   .IsRequired()
                   .HasDefaultValue(true);

            builder.Property(p => p.SN_Sistema)
                   .HasColumnName("SN_Sistema")
                   .IsRequired()
                   .HasDefaultValue(false);

            builder.Property(p => p.DataCriacao)
                   .IsRequired();

            builder.Property(p => p.DataAlteracao);

        }
    }
}
