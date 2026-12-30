using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Enums.Empresas;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Interfaces.Empresas.Repositories
{
    public interface IEmpresaRepository
    {
        Task<IEnumerable<Empresa>> BuscarEmpresaAsync();
        Task<Empresa?> BuscarEmpresaPorIdAsync(int id);
        Task<IEnumerable<Empresa>> BuscarEmpresaPorCodigoStatus(StatusEnum CodigoStatus);
        Task AdicionarEmpresaAsync(Empresa empresa);
        Task AtualizarEmpresaAsync(Empresa empresa);
        Task ExcluirEmpresaAsync(int id);
    }
}
