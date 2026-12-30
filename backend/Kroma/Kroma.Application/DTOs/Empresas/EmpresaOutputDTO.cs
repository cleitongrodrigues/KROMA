using Kroma.Domain.Enums.Empresas;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Empresas
{
    public class EmpresaOutputDTO
    {
        public int Id { get; set; }
        public string NomeEmpresa { get; set; } = string.Empty;
        public int PlanoId { get; set; }
        public string? NomePlano { get; set; }
        public StatusEnum CodigoStatus { get; set; }
        public DateTime? DataFimTeste { get; set; }
        public DateTime? DataVencimento { get; set; }
        public bool SnAtivo { get; set; }
        public DateTime DataCriacao { get; set; }
        public DateTime? DataAlteracao { get; set; }
    }
}
