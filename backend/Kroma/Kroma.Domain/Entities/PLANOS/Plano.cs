using Kroma.Domain.Entities.Base;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.Planos
{
    public class Plano : Entity
    {
        public string CodigoPlano { get; private set; }
        public string NomePlano { get; private set; }
        public decimal ValorMensalidade { get; private set; }
        public int TotalLimiteUsuarios { get; private set; }
        public int TotalLimiteProjetos { get; private set; }
        public bool SN_Ativo { get; private set; }

        //Criamos o construtor para garantir que todas as propriedades obrigatórias sejam inicializadas no momento da criação do objeto.
        public Plano(string  codigoPlano, 
                     string  nomePlano, 
                     decimal valorMensalidade, 
                     int     totalLimiteUsuarios, 
                     int     totalLimiteProjetos, 
                     bool    sn_ativo)
        {
            CodigoPlano         = codigoPlano;
            NomePlano           = nomePlano;
            ValorMensalidade    = valorMensalidade;
            TotalLimiteUsuarios = totalLimiteUsuarios;
            TotalLimiteProjetos = totalLimiteProjetos;
            SN_Ativo            = sn_ativo;
        }

        protected Plano() { }

        // Atualiza os dados do plano com os valores fornecidos
        public void Atualizar(
            string  codigoPlano,
            string  nomePlano,
            decimal valorMensalidade,
            int     totalLimiteUsuarios,
            int     totalLimiteProjetos,
            bool    snAtivo)
        {
            CodigoPlano         = codigoPlano;
            NomePlano           = nomePlano;
            ValorMensalidade    = valorMensalidade;
            TotalLimiteUsuarios = totalLimiteUsuarios;
            TotalLimiteProjetos = totalLimiteProjetos;
            SN_Ativo            = snAtivo;
            AtualizarDataAlteracao();
        }

        public void Inativar()
        {
            SN_Ativo = false;
            AtualizarDataAlteracao();
        }
    }
}
