using Kroma.Domain.Entities.Planos;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Interfaces.Planos.Repositories
{
    public interface IPlanoRepository
    {
        Task<IEnumerable<Plano>> BuscarTodosPlanosAsync();
        Task<Plano?> BuscarPlanoPorIdAsync(int id);
        Task<Plano?> BuscarPlanoPorCodigoAsync(string codigo);
        Task AdicionarPlanoAsync(Plano plano);
        Task AtualizarPlanoAsync(Plano plano);
        Task ExcluirPlanoAsync(int id);
    }
}
