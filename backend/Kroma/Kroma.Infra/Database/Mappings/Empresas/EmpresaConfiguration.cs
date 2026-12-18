using Kroma.Domain.Entities.Empresas;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Database.Mappings.Empresas
{
    public class EmpresaConfiguration : IEntityTypeConfiguration<Empresa>
    {
        public void Configure(EntityTypeBuilder<Empresa> builder)
        {
            builder.ToTable("EMPRESAS", t =>
            {
                t.HasCheckConstraint("CK_EMPRESAS_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
            });

            builder.HasKey(p => p.Id);

            builder.Property(p => p.NomeEmpresa)
                .IsRequired()
                .HasMaxLength(80);

            builder.Property(p => p.PlanoId)
                .HasColumnName("ID_Plano")
                .IsRequired();

            builder.HasOne(p => p.Plano)
                .WithMany()
                .HasForeignKey(p => p.PlanoId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Property(p => p.CodigoStatus)
                .HasConversion<string>()
                .IsRequired()
                .HasMaxLength(20);

            builder.Property(p => p.SnAtivo)
                .HasColumnName("SN_Ativo")
                .IsRequired()
                .HasDefaultValue(true);

            builder.Property(p => p.DataFimTeste);

            builder.Property(p => p.DataVencimento);

            builder.Property(p => p.DataCriacao)
                .IsRequired();

            builder.Property(p => p.DataAlteracao);
        }
    }
}
