using Kroma.Application.DTOs.Permissoes;
using Kroma.Application.DTOs.PerfisPermissoes;
using Kroma.Application.Interfaces.PerfisPermissoes.Services;
using Kroma.Domain.Entities.Permissoes;
using Kroma.Domain.Entities.PerfisPermissoes;
using Kroma.Domain.Interfaces.PerfisPermissoes.Repositories;

namespace Kroma.Application.Services.PerfisPermissoes
{
    public class PerfilPermissaoService : IPerfilPermissaoService
    {
        private readonly IPerfilPermissaoRepository _perfilPermissaoRepository;

        public PerfilPermissaoService(IPerfilPermissaoRepository perfilPermissaoRepository)
        {
            _perfilPermissaoRepository = perfilPermissaoRepository;
        }

        public async Task AdicionarPerfilPermissaoAsync(int perfilAcessoId, PerfilPermissaoInputDto dto)
        {
            var perfilPermissaoExistente = await _perfilPermissaoRepository.BuscarPerfilPermissaoAsync(perfilAcessoId, dto.PermissaoId);
            
            if (perfilPermissaoExistente != null)
                throw new InvalidOperationException("A permissão já está associada a este perfil de acesso.");


            var novoPerfilPermissao = new PerfilPermissao(perfilAcessoId, dto.PermissaoId);
            await _perfilPermissaoRepository.AdicionarPerfilPermissaoAsync(novoPerfilPermissao);
        }

        public async Task<IEnumerable<PermissaoOutputDto>> BuscarPermissoesPorPerfilAcessoIdAsync(int perfilAcessoId)
        {
            var permissoes = await _perfilPermissaoRepository.BuscarPermissoesPorPerfilAcessoIdAsync(perfilAcessoId);
            return permissoes.Select(ParaOutputDto);
        }

        public async Task ExcluirPerfilPermissaoAsync(int perfilAcessoId, int permissaoId)
        {
            var perfilPermissao = await _perfilPermissaoRepository.BuscarPerfilPermissaoAsync(perfilAcessoId, permissaoId);
            
            if (perfilPermissao == null)
                throw new InvalidOperationException("A permissão não está associada a este perfil de acesso.");

            await _perfilPermissaoRepository.ExcluirPerfilPermissaoAsync(perfilPermissao);
        }

        private static PermissaoOutputDto ParaOutputDto(Permissao permissao) => new()
        {
            Id              = permissao.Id,
            CodigoPermissao = permissao.CodigoPermissao,
            NomePermissao   = permissao.NomePermissao,
            NomeModulo      = permissao.NomeModulo,
            DataCriacao     = permissao.DataCriacao,
            DataAlteracao   = permissao.DataAlteracao
        };
    }
}
