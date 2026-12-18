using Kroma.Domain.Entities.PerfisPermissoes;

namespace Kroma.Domain.Interfaces.PerfisPermissoes.Repositories
{
    public interface IPerfilPermissaoRepository
    {
        Task AdicionarPerfilPermissaoAsync(PerfilPermissao perfilPermissao);
    }
}
