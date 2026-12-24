using Kroma.Domain.Entities.PerfisPermissoes;
using Kroma.Domain.Entities.Permissoes;

namespace Kroma.Domain.Interfaces.PerfisPermissoes.Repositories
{
    public interface IPerfilPermissaoRepository
    {
        Task<IEnumerable<Permissao>> BuscarPermissoesPorPerfilAcessoIdAsync(int perfilAcessoId);
        Task AdicionarPerfilPermissaoAsync(PerfilPermissao perfilPermissao);
        Task<PerfilPermissao?> BuscarPerfilPermissaoAsync(int perfilAcessoId, int permissaoId);
        Task ExcluirPerfilPermissaoAsync(PerfilPermissao perfilPermissao);
    }
}
