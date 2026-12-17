using Kroma.Application.DTOs.Permissoes;
using Kroma.Application.DTOs.Planos;
using Kroma.Application.Interfaces.Permissoes.Services;
using Kroma.Domain.Entities.Permissoes;
using Kroma.Domain.Entities.Planos;
using Kroma.Domain.Interfaces.Permissoes.Repositories;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Services.Permissoes
{
    public class PermissaoService : IPermissaoService
    {
        private readonly IPermissaoRepository _permissaoRepository;

        public PermissaoService(IPermissaoRepository permissaoRepository)
        {
            _permissaoRepository = permissaoRepository;
        }

        public async Task<IEnumerable<PermissaoOutputDto>> BuscarTodasPermissoesAsync()
        {
            var permissoes = await _permissaoRepository.BuscarTodasPermissoesAsync();

            return permissoes.Select(ParaOutputDto);
        }

        public async Task<PermissaoOutputDto?> BuscarPermissaoPorIdAsync(int id)
        {
            var permissao = await _permissaoRepository.BuscarPermissaoPorIdAsync(id);

            return permissao is null ? null : ParaOutputDto(permissao);
        }

        public async Task<PermissaoOutputDto?> BuscarPermissaoPorCodigoAsync(string codigoPermissao)
        {
            var permissao = await _permissaoRepository.BuscarPermissaoPorCodigoAsync(codigoPermissao);

            return permissao is null ? null : ParaOutputDto(permissao);
        }

        public async Task<PermissaoOutputDto> AdicionarPermissaoAsync(PermissaoInputDto dto)
        {
            var permissaoExiste = await _permissaoRepository.BuscarPermissaoPorCodigoAsync(dto.CodigoPermissao);

            if (permissaoExiste is not null)
                throw new InvalidOperationException("Já existe uma permissão cadastrada com este código.");

            var permissao = new Permissao(
                dto.CodigoPermissao,
                dto.NomePermissao,
                dto.NomeModulo
            );

            await _permissaoRepository.AdicionarPermissaoAsync(permissao);

            return ParaOutputDto(permissao);
        }

        public async Task<PermissaoOutputDto> AtualizarPermissaoAsync(int id, PermissaoInputDto dto)
        {
            var permissao = await _permissaoRepository.BuscarPermissaoPorIdAsync(id);

            if (permissao is null)
                throw new InvalidOperationException("Permissão não encontrada.");

            permissao.Atualizar(
                dto.CodigoPermissao,
                dto.NomePermissao,
                dto.NomeModulo
            );

            await _permissaoRepository.AtualizarPermissaoAsync(permissao);

            return ParaOutputDto(permissao);
        }

        public async Task ExcluirPermissaoAsync(int id)
        {
            var permissao = await _permissaoRepository.BuscarPermissaoPorIdAsync(id);

            if (permissao is null)
                throw new InvalidOperationException("Permissão não encontrada.");

            await _permissaoRepository.ExcluirPermissaoAsync(id);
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
