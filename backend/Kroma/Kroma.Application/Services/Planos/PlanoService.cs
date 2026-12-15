using Kroma.Application.DTOs.Planos;
using Kroma.Application.Interfaces.Planos.Services;
using Kroma.Domain.Entities.Planos;
using Kroma.Domain.Interfaces.Planos.Repositories;

namespace Kroma.Application.Services.Planos.Services
{
    public class PlanoService : IPlanoService
    {
        private readonly IPlanoRepository _planoRepository;

        public PlanoService(IPlanoRepository planoRepository)
        {
            _planoRepository = planoRepository;
        }

        public async Task<IEnumerable<PlanoOutputDto>> BuscarTodosPlanosAsync()
        {
            var planos = await _planoRepository.BuscarTodosPlanosAsync();
            return planos.Select(ParaOutputDto);
        }

        public async Task<PlanoOutputDto?> BuscarPlanoPorIdAsync(int id)
        {
            var plano = await _planoRepository.BuscarPlanoPorIdAsync(id);
            return plano is null ? null : ParaOutputDto(plano);
        }

        public async Task<PlanoOutputDto?> BuscarPlanoPorCodigoAsync(string codigoPlano)
        {
            var plano = await _planoRepository.BuscarPlanoPorCodigoAsync(codigoPlano);
            return plano is null ? null : ParaOutputDto(plano);
        }

        public async Task<PlanoOutputDto> AdicionarPlanoAsync(PlanoInputDto dto)
        {
            var planoExiste = await _planoRepository.BuscarPlanoPorCodigoAsync(dto.CodigoPlano);

            if (planoExiste is not null)
                throw new InvalidOperationException("Já existe um plano cadastrado com este código.");

            // Cria uma nova instância da entidade Plano com os dados do DTO de entrada
            var plano = new Plano(
                dto.CodigoPlano,
                dto.NomePlano,
                dto.ValorMensalidade,
                dto.TotalLimiteUsuarios,
                dto.TotalLimiteProjetos,
                dto.SN_Ativo);

            await _planoRepository.AdicionarPlanoAsync(plano);
            return ParaOutputDto(plano);
        }

        public async Task<PlanoOutputDto> AtualizarPlanoAsync(int id, PlanoInputDto dto)
        {
            var plano = await _planoRepository.BuscarPlanoPorIdAsync(id);

            if (plano is null)
                throw new InvalidOperationException("Plano não encontrado.");

            // Atualiza os dados do plano com os valores do DTO de entrada
            plano.Atualizar(
                dto.CodigoPlano,
                dto.NomePlano,
                dto.ValorMensalidade,
                dto.TotalLimiteUsuarios,
                dto.TotalLimiteProjetos,
                dto.SN_Ativo);

            await _planoRepository.AtualizarPlanoAsync(plano);
            return ParaOutputDto(plano);
        }

        public async Task ExcluirPlanoAsync(int id)
        {
            var plano = await _planoRepository.BuscarPlanoPorIdAsync(id);

            if (plano is null)
                throw new InvalidOperationException("Plano não encontrado.");

            await _planoRepository.ExcluirPlanoAsync(id);
        }

        // Faz o mapeamento da entidade para o DTO de saída
        private static PlanoOutputDto ParaOutputDto(Plano plano) => new()
        {
            Id                  = plano.Id,
            CodigoPlano         = plano.CodigoPlano,
            NomePlano           = plano.NomePlano,
            ValorMensalidade    = plano.ValorMensalidade,
            TotalLimiteUsuarios = plano.TotalLimiteUsuarios,
            TotalLimiteProjetos = plano.TotalLimiteProjetos,
            SN_Ativo            = plano.SN_Ativo,
            DataCriacao         = plano.DataCriacao,
            DataAlteracao       = plano.DataAlteracao
        };
    }
}
