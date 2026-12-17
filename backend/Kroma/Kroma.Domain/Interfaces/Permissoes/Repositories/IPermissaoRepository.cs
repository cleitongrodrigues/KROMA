using Kroma.Domain.Entities.Permissoes;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Interfaces.Permissoes.Repositories
{
    public interface IPermissaoRepository
    {
        Task<IEnumerable<Permissao>> BuscarTodasPermissoesAsync();
        Task<Permissao?> BuscarPermissaoPorIdAsync(int id);
        Task<Permissao?> BuscarPermissaoPorCodigoAsync(string codigoPermissao);
        Task AdicionarPermissaoAsync(Permissao permissao);
        Task AtualizarPermissaoAsync(Permissao permissao);
        Task ExcluirPermissaoAsync(int id);
    }
}
