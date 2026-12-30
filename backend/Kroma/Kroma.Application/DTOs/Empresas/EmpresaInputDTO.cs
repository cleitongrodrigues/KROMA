using Kroma.Domain.Enums.Empresas;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Empresas
{
    public class EmpresaInputDTO
    {
        public string NomeEmpresa { get; set; }
        public int PlanoId { get; set; }
        public StatusEnum CodigoStatus { get; set; }
        public DateTime? DataFimTeste { get; set; }
        public DateTime? DataVencimento { get; set; }
        public bool SnAtivo { get; set; } = true;
    }
}
