using Kroma.Domain.Entities.Usuarios;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Database.Mappings.Usuarios
{
    public class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
    {
        public void Configure(EntityTypeBuilder<Usuario> builder)
        {
            builder.ToTable("USUARIOS", t => 
            {
                t.HasCheckConstraint("CK_USUARIOS_SN_Ativo", "\"SN_Ativo\" IN ('S', 'N')");
            });

            builder.HasKey(p => p.Id);

            builder.Property(p => p.EmpresaId)
                .HasColumnName("ID_Empresa")
                .IsRequired();

            builder.HasOne(p => p.Empresa)
                .WithMany()
                .HasForeignKey(p => p.EmpresaId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Property(p => p.PerfilAcessoId)
                .HasColumnName("ID_PerfilAcesso")
                .IsRequired();

            builder.HasOne(p => p.PerfilAcesso)
                .WithMany()
                .HasForeignKey(p => p.PerfilAcessoId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Property(p => p.NomeUsuario)
                .IsRequired()
                .HasMaxLength(80);

            builder.Property(p => p.Email)
                .IsRequired()
                .HasMaxLength(80);
            
            builder.HasIndex(p => p.Email)
                .IsUnique();

            builder.Property(p => p.SenhaHash)
                .IsRequired()
                .HasMaxLength(256);

            builder.Property(p => p.CodigoIniciais)
                .IsRequired()
                .HasMaxLength(2);

            builder.Property(p => p.NomeCargo)
                .IsRequired()
                .HasMaxLength(80);

            builder.Property(p => p.CodigoGithubId)
                .HasColumnName("ID_CodigoGithub");

            builder.HasIndex(p => p.CodigoGithubId)
                .IsUnique();

            builder.Property(p => p.NomeGithub)
                .HasMaxLength(80);

            builder.Property(p => p.TokenGithub);

            builder.Property(p => p.UrlFoto)
                .HasMaxLength(256);

            builder.Property(p => p.SnAtivo)
                .HasColumnName("SN_Ativo")
                .IsRequired()
                .HasDefaultValue(true);

            builder.Property(p => p.DataCriacao)
                .IsRequired();

            builder.Property(p => p.DataAlteracao);

        }
    }
}
