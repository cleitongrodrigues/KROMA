using Kroma.Domain.Entities.Base;
using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Entities.PerfisAcesso;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.Usuarios
{
    public class Usuario : Entity
    {
        public int EmpresaId { get; private set; }
        public int PerfilAcessoId { get; private set; }
        public string NomeUsuario { get; private set; }
        public string Email { get; private set; }
        public string SenhaHash { get; private set; }
        public string CodigoIniciais { get; private set; }
        public string NomeCargo { get; private set; }
        public string? CodigoGithubId { get; private set; }
        public string? NomeGithub { get; private set; }
        public string? TokenGithub { get; private set; }
        public string? UrlFoto { get; private set; }
        public bool SnAtivo { get; private set; }
        public Empresa Empresa { get; private set; } = null!;
        public PerfilAcesso PerfilAcesso { get; private set; } = null!;

        public Usuario(int    empresaId, 
                       int    perfilAcessoId,
                       string nomeUsuario,
                       string email, 
                       string senhaHash, 
                       string codigoIniciais, 
                       string nomeCargo, 
                       string codigoGithubId, 
                       string nomeGithub, 
                       string tokenGithub, 
                       string urlFoto, 
                       bool   snAtivo)
        {
            EmpresaId      = empresaId;
            PerfilAcessoId = perfilAcessoId;
            NomeUsuario    = nomeUsuario;
            Email          = email;
            SenhaHash      = senhaHash;
            CodigoIniciais = codigoIniciais;
            NomeCargo      = nomeCargo;
            CodigoGithubId = codigoGithubId;
            NomeGithub     = nomeGithub;
            TokenGithub    = tokenGithub;
            UrlFoto        = urlFoto;
            SnAtivo        = snAtivo;
        }

        protected Usuario() { }

        public void Atualizar(int    empresaId,
                              int    perfilAcessoId,
                              string nomeUsuario,
                              string email,
                              string senhaHash,
                              string codigoIniciais,
                              string nomeCargo,
                              string codigoGithubId,
                              string nomeGithub,
                              string tokenGithub,
                              string urlFoto,
                              bool   snAtivo)
        {
            EmpresaId      = empresaId;
            PerfilAcessoId = perfilAcessoId;
            NomeUsuario    = nomeUsuario;
            Email          = email;
            SenhaHash      = senhaHash;
            CodigoIniciais = codigoIniciais;
            NomeCargo      = nomeCargo;
            CodigoGithubId = codigoGithubId;
            NomeGithub     = nomeGithub;
            TokenGithub    = tokenGithub;
            UrlFoto        = urlFoto;
            SnAtivo        = snAtivo;
            AtualizarDataAlteracao();
        }

        public void Inativar()
        {
            SnAtivo = false;
            AtualizarDataAlteracao();
        }
    }
}
