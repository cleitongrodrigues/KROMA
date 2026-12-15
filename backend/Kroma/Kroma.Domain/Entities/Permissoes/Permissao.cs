using Kroma.Domain.Entities.Base;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.Permissoes
{
    public class Permissao : Entity
    {
        public string CodigoPermissao { get; private set; }
        public string NomePermissao { get; private set; }
        public string NomeModulo { get; private set; }

        public Permissao(string codigoPermissao, string nomePermissao, string nomeModulo)
        {
            CodigoPermissao = codigoPermissao;
            NomePermissao   = nomePermissao;
            NomeModulo      = nomeModulo;
        }

        protected Permissao() { }

        public void Atualizar(string codigoPermissao, 
                              string nomePermissao, 
                              string nomeModulo)
        {
            CodigoPermissao = codigoPermissao;
            NomePermissao   = nomePermissao;
            NomeModulo      = nomeModulo;
            AtualizarDataAlteracao();
        }
    }
}
