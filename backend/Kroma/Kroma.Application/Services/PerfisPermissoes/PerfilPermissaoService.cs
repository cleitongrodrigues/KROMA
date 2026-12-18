using Kroma.Application.DTOs.PerfisPermissoes;
using Kroma.Application.Interfaces.PerfisPermissoes.Services;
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
    }
}
