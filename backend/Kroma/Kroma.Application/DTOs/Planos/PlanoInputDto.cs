using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Planos
{
    public class PlanoInputDto
    {
        public string CodigoPlano { get; set; }
        public string NomePlano { get; set; }
        public decimal ValorMensalidade { get; set; }
        public int TotalLimiteUsuarios { get; set; }
        public int TotalLimiteProjetos { get; set; }
        public bool SN_Ativo { get; set; }
    }
}
