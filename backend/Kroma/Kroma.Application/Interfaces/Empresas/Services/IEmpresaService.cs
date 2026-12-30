using Kroma.Application.DTOs.Empresas;
using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Enums.Empresas;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Interfaces.Empresas.Services
{
    public interface IEmpresaService
    {
        Task<IEnumerable<EmpresaOutputDTO>> BuscarEmpresaAsync();
        Task<EmpresaOutputDTO?> BuscarEmpresaPorIdAsync(int id);
        Task<IEnumerable<EmpresaOutputDTO>> BuscarEmpresaPorCodigoStatus(StatusEnum CodigoStatus);
        Task<EmpresaOutputDTO> AdicionarEmpresaAsync(EmpresaInputDTO empresa);
        Task<EmpresaOutputDTO> AtualizarEmpresaAsync(int id, EmpresaInputDTO empresa);
        Task ExcluirEmpresaAsync(int id);
    }
}
