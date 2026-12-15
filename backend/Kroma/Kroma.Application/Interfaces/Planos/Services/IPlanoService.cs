using Kroma.Application.DTOs.Planos;

namespace Kroma.Application.Interfaces.Planos.Services
{
    public interface IPlanoService
    {
        Task<IEnumerable<PlanoOutputDto>> BuscarTodosPlanosAsync();
        Task<PlanoOutputDto?> BuscarPlanoPorIdAsync(int id);
        Task<PlanoOutputDto?> BuscarPlanoPorCodigoAsync(string codigoPlano);
        Task<PlanoOutputDto> AdicionarPlanoAsync(PlanoInputDto dto);
        Task<PlanoOutputDto> AtualizarPlanoAsync(int id, PlanoInputDto dto);
        Task ExcluirPlanoAsync(int id);
    }
}
