using Kroma.Domain.Entities.PerfisAcesso;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Interfaces.PerfisAcesso.Repositories
{
    public interface IPerfilAcessoRepository
    {
        Task<IEnumerable<PerfilAcesso>> BuscarTodosPerfisAcessoAsync();
        Task<PerfilAcesso?> BuscarPerfilAcessoPorIdAsync(int id);
        Task<PerfilAcesso?> BuscarPerfilAcessoPorCodigoAsync(string codigoPerfil);
        Task AdicionarPerfilAcessoAsync(PerfilAcesso perfilAcesso);
        Task AtualizarPerfilAcessoAsync(PerfilAcesso perfilAcesso);
        Task ExcluirPerfilAcessoAsync(int id);
    }
}
