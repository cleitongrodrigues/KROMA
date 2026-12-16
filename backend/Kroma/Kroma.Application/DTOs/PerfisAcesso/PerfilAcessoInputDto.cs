using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.PerfisAcesso
{
    public class PerfilAcessoInputDto
    {
        public string CodigoPerfil { get; set; }
        public string NomePerfil { get; set; }
        public string? DescricaoPerfil { get; set; }
        public bool SN_Ativo { get; set; }


    }
}
