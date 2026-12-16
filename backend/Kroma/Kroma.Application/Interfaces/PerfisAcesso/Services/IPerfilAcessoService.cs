using Kroma.Application.DTOs.PerfisAcesso;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Interfaces.PerfisAcesso.Services
{
    public interface IPerfilAcessoService
    {
        Task<IEnumerable<PerfilAcessoOutputDto>> BuscarTodosPerfisAcessoAsync();
        Task<PerfilAcessoOutputDto?> BuscarPerfilAcessoPorIdAsync(int id);
        Task<PerfilAcessoOutputDto?> BuscarPerfilAcessoPorCodigoAsync(string codigoPerfil);
        Task<PerfilAcessoOutputDto> AdicionarPerfilAcessoAsync(PerfilAcessoInputDto dto);
        Task<PerfilAcessoOutputDto> AtualizarPerfilAcessoAsync(int id, PerfilAcessoInputDto dto);
        Task ExcluirPerfilAcessoAsync(int id);


    }
}
