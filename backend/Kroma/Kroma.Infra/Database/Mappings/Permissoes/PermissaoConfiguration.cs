using Kroma.Domain.Entities.Permissoes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Database.Mappings.Permissoes
{
    public class PermissaoConfiguration : IEntityTypeConfiguration<Permissao>
    {
        public void Configure(EntityTypeBuilder<Permissao> builder)
        {
            builder.ToTable("PERMISSOES");

            builder.HasKey(p => p.Id);

            builder.Property(p => p.CodigoPermissao)
                .IsRequired()
                .HasMaxLength(30);

            builder.HasIndex(p => p.CodigoPermissao)
                .IsUnique();

            builder.Property(p => p.NomePermissao)
                .IsRequired()
                .HasMaxLength(80);

            builder.Property(p => p.NomeModulo)
                .IsRequired()
                .HasMaxLength(80);

            builder.Property(p => p.DataCriacao)
                .IsRequired();

            builder.Property(p => p.DataAlteracao);
        }    
    }
}
