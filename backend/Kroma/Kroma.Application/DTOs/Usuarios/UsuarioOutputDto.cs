using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Usuarios
{
    public class UsuarioOutputDto
    {
        public int Id { get; set; }
        public int EmpresaId { get; set; }
        public int PerfilAcessoId { get; set; }
        public string NomeUsuario { get; set; }
        public string Email { get; set; }
        public string CodigoIniciais { get; set; }
        public string NomeCargo { get; set; }
        public string? CodigoGithubId { get; set; }
        public string? NomeGithub { get; set; }
        public string? UrlFoto { get; set; }
        public bool SnAtivo { get; set; }
    }
}