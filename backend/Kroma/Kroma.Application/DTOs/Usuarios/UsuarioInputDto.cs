using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Entities.PerfisAcesso;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Usuarios
{
    public class UsuarioInputDto
    {
        public int EmpresaId { get; set; }
        public int PerfilAcessoId { get; set; }
        public string NomeUsuario { get; set; }
        public string Email { get; set; }
        public string SenhaHash { get; set; }
        public string CodigoIniciais { get; set; }
        public string NomeCargo { get; set; }
        public string? CodigoGithubId { get; set; }
        public string? NomeGithub { get; set; }
        public string? TokenGithub { get; set; }
        public string? UrlFoto { get; set; }
        public bool SnAtivo { get; set; } = true;
    }
}