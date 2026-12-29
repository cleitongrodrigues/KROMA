using Kroma.Domain.Entities.Base;
using Kroma.Domain.Entities.Planos;
using Kroma.Domain.Enums.Empresas;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.Empresas
{
    public class Empresa : Entity
    {
        public string NomeEmpresa { get; private set; }
        public int PlanoId { get; private set; }
        public StatusEnum CodigoStatus { get; private set; }
        public DateTime? DataFimTeste { get; private set; }
        public DateTime? DataVencimento { get; private set; }
        public bool SnAtivo { get; private set; }
        public Plano Plano { get; private set; } = null!;

        public Empresa(string     nomeEmpresa, 
                       int        planoId, 
                       StatusEnum codigoStatus, 
                       DateTime   dataFimTeste, 
                       DateTime   dataVencimento, 
                       bool       snAtivo)
        {
            NomeEmpresa    = nomeEmpresa;
            PlanoId        = planoId;
            CodigoStatus   = codigoStatus;
            DataFimTeste   = dataFimTeste;
            DataVencimento = dataVencimento;
            SnAtivo        = snAtivo;
        }

        protected Empresa() { }

        public void AtualizarEmpresa(string     nomeEmpresa,
                                     int        planoId,
                                     StatusEnum codigoStatus,
                                     DateTime   dataFimTeste,
                                     DateTime   dataVencimento,
                                     bool       snAtivo)
        {
            NomeEmpresa    = nomeEmpresa;
            PlanoId        = planoId;
            CodigoStatus   = codigoStatus;
            DataFimTeste   = dataFimTeste;
            DataVencimento = dataVencimento;
            SnAtivo        = snAtivo;
            AtualizarDataAlteracao();
        }

        public void InativarEmpresa()
        {
            CodigoStatus = StatusEnum.Suspensa;
            SnAtivo = false;
            AtualizarDataAlteracao();
        }
    }
}
