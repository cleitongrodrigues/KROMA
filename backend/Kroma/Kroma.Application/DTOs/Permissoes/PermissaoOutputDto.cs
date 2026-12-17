using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Permissoes
{
    public class PermissaoOutputDto
    {
        public int Id { get; set; }
        public string CodigoPermissao { get; set; }
        public string NomePermissao { get; set; }
        public string NomeModulo { get; set; }
        public DateTime DataCriacao { get; set; }
        public DateTime? DataAlteracao { get; set; }
    }
}
