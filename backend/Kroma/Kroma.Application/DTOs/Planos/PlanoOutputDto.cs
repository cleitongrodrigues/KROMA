using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Planos
{
    public class PlanoOutputDto
    {
        public int Id { get; set; }
        public string CodigoPlano { get; set; }
        public string NomePlano { get; set; }
        public decimal ValorMensalidade { get; set; }
        public int TotalLimiteUsuarios { get; set; }
        public int TotalLimiteProjetos { get; set; }
        public bool SN_Ativo { get; set; }
        public DateTime DataCriacao { get; set; }
        public DateTime? DataAlteracao { get; set; }
    }
}
