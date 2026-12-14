using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Database.Conexao
{
    public class SimNaoConverter : ValueConverter<bool, string>
    {
        public SimNaoConverter() : base(
            v => v ? "S" : "N",
            v => v == "S")
        {

        }
    }
}
