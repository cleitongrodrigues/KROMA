using Kroma.Domain.Entities.Base;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.PerfisAcesso
{
    public class PerfilAcesso : Entity
    {
        public string CodigoPerfil { get; private set; }
        public string NomePerfil { get; private set; }
        public string? DescricaoPerfil { get; private set; }
        public bool SN_Sistema { get; private set; }
        public bool SN_Ativo { get; private set; }

        public PerfilAcesso (string  codigoPerfil,
                             string  nomePerfil,
                             string? descricaoPerfil,
                             bool    sn_sistema,
                             bool    sn_ativo)
        {
            CodigoPerfil    = codigoPerfil;
            NomePerfil      = nomePerfil;
            DescricaoPerfil = descricaoPerfil;
            SN_Sistema      = sn_sistema;
            SN_Ativo        = sn_ativo;
        }

        protected PerfilAcesso() {  }
    }
}
