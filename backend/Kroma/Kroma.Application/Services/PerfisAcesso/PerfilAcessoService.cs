using Kroma.Application.DTOs.PerfisAcesso;
using Kroma.Application.Interfaces.PerfisAcesso.Services;
using Kroma.Domain.Entities.PerfisAcesso;
using Kroma.Domain.Interfaces.PerfisAcesso.Repositories;

namespace Kroma.Application.Services.PerfisAcesso
{
    public class PerfilAcessoService : IPerfilAcessoService
    {
        private readonly IPerfilAcessoRepository _perfilAcessoRepository;

        public PerfilAcessoService(IPerfilAcessoRepository perfilAcessoRepository)
        {
            _perfilAcessoRepository = perfilAcessoRepository;
        }

        public async Task<IEnumerable<PerfilAcessoOutputDto>> BuscarTodosPerfisAcessoAsync()
        {
            var perfisAcesso = await _perfilAcessoRepository.BuscarTodosPerfisAcessoAsync();
            return perfisAcesso.Select(ParaOutputDto);
        }

        public async Task<PerfilAcessoOutputDto?> BuscarPerfilAcessoPorIdAsync(int id)
        {
            var perfilAcesso = await _perfilAcessoRepository.BuscarPerfilAcessoPorIdAsync(id);
            return perfilAcesso is null ? null : ParaOutputDto(perfilAcesso);
        }

        public async Task<PerfilAcessoOutputDto?> BuscarPerfilAcessoPorCodigoAsync(string codigoPerfil)
        {
            var perfilAcesso = await _perfilAcessoRepository.BuscarPerfilAcessoPorCodigoAsync(codigoPerfil);
            return perfilAcesso is null ? null : ParaOutputDto(perfilAcesso);
        }

        public async Task<PerfilAcessoOutputDto> AdicionarPerfilAcessoAsync(PerfilAcessoInputDto dto)
        {
            var perfilAcessoExiste = await _perfilAcessoRepository.BuscarPerfilAcessoPorCodigoAsync(dto.CodigoPerfil);

            if (perfilAcessoExiste is not null)
                throw new InvalidOperationException("Já existe um perfil de acesso cadastrado com este código.");

            var perfilAcesso = new PerfilAcesso(
                dto.CodigoPerfil,
                dto.NomePerfil,
                dto.DescricaoPerfil,
                false,
                dto.SN_Ativo);

            await _perfilAcessoRepository.AdicionarPerfilAcessoAsync(perfilAcesso);
            return ParaOutputDto(perfilAcesso);
        }

        public async Task<PerfilAcessoOutputDto> AtualizarPerfilAcessoAsync(int id, PerfilAcessoInputDto dto)
        {
            var perfilAcesso = await _perfilAcessoRepository.BuscarPerfilAcessoPorIdAsync(id);
            
            if (perfilAcesso is null)
                throw new InvalidOperationException("Perfil de acesso não encontrado.");

            if (perfilAcesso.SN_Sistema && !dto.SN_Ativo)                                     
                throw new InvalidOperationException("Perfis de sistema não podem ser inativados.");

            perfilAcesso.Atualizar(
                dto.CodigoPerfil,
                dto.NomePerfil,
                dto.DescricaoPerfil,
                dto.SN_Ativo);

            await _perfilAcessoRepository.AtualizarPerfilAcessoAsync(perfilAcesso);
            return ParaOutputDto(perfilAcesso);
        }

        public async Task ExcluirPerfilAcessoAsync(int id)
        {
            var perfilAcesso = await _perfilAcessoRepository.BuscarPerfilAcessoPorIdAsync(id);
            
            if (perfilAcesso is null)
                throw new InvalidOperationException("Perfil de acesso não encontrado.");
            
            if (perfilAcesso.SN_Sistema)
                throw new InvalidOperationException("Perfis de sistema não podem ser excluídos.");
            if (!perfilAcesso.SN_Ativo)
                throw new InvalidOperationException("Perfis de acesso inativos não podem ser excluídos.");

            await _perfilAcessoRepository.ExcluirPerfilAcessoAsync(id);
        }

        private static PerfilAcessoOutputDto ParaOutputDto(PerfilAcesso perfilAcesso) => new ()
        {
            Id              = perfilAcesso.Id,
            CodigoPerfil    = perfilAcesso.CodigoPerfil,
            NomePerfil      = perfilAcesso.NomePerfil,
            DescricaoPerfil = perfilAcesso.DescricaoPerfil,
            SN_Sistema      = perfilAcesso.SN_Sistema,
            SN_Ativo        = perfilAcesso.SN_Ativo,
            DataCriacao     = perfilAcesso.DataCriacao,
            DataAlteracao   = perfilAcesso.DataAlteracao
        };
    }
}
