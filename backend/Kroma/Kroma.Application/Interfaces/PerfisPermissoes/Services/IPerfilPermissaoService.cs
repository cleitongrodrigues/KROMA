using Kroma.Application.DTOs.PerfisPermissoes;
using Kroma.Application.DTOs.Permissoes;

namespace Kroma.Application.Interfaces.PerfisPermissoes.Services
{
    public interface IPerfilPermissaoService
    {
        Task<IEnumerable<PermissaoOutputDto>> BuscarPermissoesPorPerfilAcessoIdAsync(int perfilAcessoId);
        Task AdicionarPerfilPermissaoAsync(int perfilAcessoId, PerfilPermissaoInputDto dto);
        Task ExcluirPerfilPermissaoAsync(int perfilAcessoId, int permissaoId);
    }
}
