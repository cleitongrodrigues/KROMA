using Kroma.Domain.Entities.PerfisPermissoes;

namespace Kroma.Domain.Interfaces.PerfisPermissoes.Repositories
{
    public interface IPerfilPermissaoRepository
    {
        Task AdicionarPerfilPermissaoAsync(PerfilPermissao perfilPermissao);
        Task<PerfilPermissao?> BuscarPerfilPermissaoAsync(int perfilAcessoId, int permissaoId);
    }
}
