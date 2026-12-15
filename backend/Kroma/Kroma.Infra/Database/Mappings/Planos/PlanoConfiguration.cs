using Kroma.Domain.Entities.Planos;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Database.Mappings.Planos
{
    public class PlanoConfiguration : IEntityTypeConfiguration<Plano>
    {
        public void Configure(EntityTypeBuilder<Plano> builder)
        {
            builder.ToTable("PLANOS", t =>
            {
                t.HasCheckConstraint("CK_PLANOS_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
            });

            builder.HasKey(p => p.Id);

            builder.Property(p => p.CodigoPlano)
                .IsRequired()
                .HasMaxLength(30);

            builder.HasIndex(p => p.CodigoPlano)
                .IsUnique();

            builder.Property(p => p.NomePlano)
                .IsRequired()
                .HasMaxLength(80);

            builder.Property(p => p.ValorMensalidade)
                .IsRequired()
                .HasPrecision(10, 2);

            builder.Property(p => p.TotalLimiteUsuarios)
                .IsRequired();

            builder.Property(p => p.TotalLimiteProjetos)
                .IsRequired();

            builder.Property(p => p.SN_Ativo)
                .HasColumnName("SN_Ativo")
                .IsRequired()
                .HasDefaultValue(true);

            builder.Property(p => p.DataCriacao)
                .IsRequired();

            builder.Property(p => p.DataAlteracao);
        }
    }
}
