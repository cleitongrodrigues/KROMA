using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.PerfisAcesso
{
    public class PerfilAcessoOutputDto
    {
        public int Id { get; set; }
        public string CodigoPerfil { get; set; }
        public string NomePerfil { get; set; }
        public string? DescricaoPerfil { get; set; }
        public bool SN_Ativo { get; set; }
        public bool SN_Sistema { get; set; }
        public DateTime DataCriacao { get; set; }
        public DateTime? DataAlteracao { get; set; }
    }
}
