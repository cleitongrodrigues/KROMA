using Kroma.Domain.Entities.Base;
using Kroma.Domain.Entities.Usuarios;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.RefreshTokens
{
    public class RefreshToken : Entity
    {
        public int UsuarioId { get; private set; }
        public string TokenHash { get; private set; }
        public DateTime DataExpiracao { get; private set; }
        public bool SnRevogado { get; private set; }
        public Usuario Usuario { get; private set; } = null!;

        public RefreshToken(int      usuarioId,
                            string   tokenHash,
                            DateTime dataExpiracao,
                            bool     snRevogado)
        {
            UsuarioId     = usuarioId;
            TokenHash     = tokenHash;
            DataExpiracao = dataExpiracao;
            SnRevogado    = snRevogado;
        }

        protected RefreshToken() { }

        public void Atualizar(int      usuarioId,
                              string   tokenHash,
                              DateTime dataExpiracao,
                              bool     snRevogado)
        {
            UsuarioId     = usuarioId;
            TokenHash     = tokenHash;
            DataExpiracao = dataExpiracao;
            SnRevogado    = snRevogado;
            AtualizarDataAlteracao();
        }

        public void Revogar()
        {
            SnRevogado = true;
            AtualizarDataAlteracao();
        }
    }
}