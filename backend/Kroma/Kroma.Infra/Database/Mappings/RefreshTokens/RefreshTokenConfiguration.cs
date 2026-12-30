using Kroma.Domain.Entities.RefreshTokens;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kroma.Infra.Database.Mappings.RefreshTokens
{
    public class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
    {
        public void Configure(EntityTypeBuilder<RefreshToken> builder)
        {
            builder.ToTable("REFRESH_TOKENS", t =>
            {
                t.HasCheckConstraint("CK_REFRESH_TOKENS_SN_Revogado", "\"SN_Revogado\" IN ('S', 'N')");
            });

            builder.HasKey(r => r.Id);

            builder.Property(r => r.UsuarioId)
                .HasColumnName("ID_Usuario")
                .IsRequired();

            builder.HasOne(r => r.Usuario)
                .WithMany()
                .HasForeignKey(r => r.UsuarioId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Property(r => r.TokenHash)
                .IsRequired();

            builder.HasIndex(r => r.TokenHash)
                .IsUnique();

            builder.Property(r => r.DataExpiracao)
                .IsRequired();

            builder.Property(r => r.SnRevogado)
                .HasColumnName("SN_Revogado")
                .IsRequired()
                .HasDefaultValue(false);

            builder.Property(r => r.DataCriacao)
                .IsRequired();

            builder.Property(r => r.DataAlteracao);
        }
    }
}
