using Kroma.Application.DTOs.Permissoes;
using Kroma.Domain.Entities.Permissoes;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Interfaces.Permissoes.Services
{
    public interface IPermissaoService
    {
        Task<IEnumerable<PermissaoOutputDto>> BuscarTodasPermissoesAsync();
        Task<PermissaoOutputDto?> BuscarPermissaoPorIdAsync(int id);
        Task<PermissaoOutputDto?> BuscarPermissaoPorCodigoAsync(string codigoPermissao);
        Task<PermissaoOutputDto> AdicionarPermissaoAsync(PermissaoInputDto dto);
        Task<PermissaoOutputDto> AtualizarPermissaoAsync(int id, PermissaoInputDto dto);
        Task ExcluirPermissaoAsync(int id);
    }
}
