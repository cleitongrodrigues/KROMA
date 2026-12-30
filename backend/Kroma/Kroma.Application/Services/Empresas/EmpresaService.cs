using Kroma.Application.DTOs.Empresas;
using Kroma.Application.Interfaces.Empresas.Services;
using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Enums.Empresas;
using Kroma.Domain.Interfaces.Empresas.Repositories;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Services.Empresas
{
    public class EmpresaService : IEmpresaService
    {
        private readonly IEmpresaRepository _empresaRepository;

        public EmpresaService(IEmpresaRepository empresaRepository)
        {
            _empresaRepository = empresaRepository;
        }

        public async Task<IEnumerable<EmpresaOutputDTO>> BuscarEmpresaAsync()
        {
            var empresas = await _empresaRepository.BuscarEmpresaAsync();

            return empresas.Select(ParaOutputDto);
        }

        public async Task<EmpresaOutputDTO?> BuscarEmpresaPorIdAsync(int id)
        {
            var empresa = await _empresaRepository.BuscarEmpresaPorIdAsync(id);

            return empresa is null ? null : ParaOutputDto(empresa);
        }

        public async Task<IEnumerable<EmpresaOutputDTO>> BuscarEmpresaPorCodigoStatus(StatusEnum CodigoStatus)
        {
            var empresa = await _empresaRepository.BuscarEmpresaPorCodigoStatus(CodigoStatus);

            return empresa.Select(ParaOutputDto);
        }

        public async Task<EmpresaOutputDTO> AdicionarEmpresaAsync(EmpresaInputDTO dto)
        {
            var empresa = new Empresa(
                dto.NomeEmpresa,
                dto.PlanoId,
                dto.CodigoStatus,
                dto.DataFimTeste,
                dto.DataVencimento,
                dto.SnAtivo = true);

            await _empresaRepository.AdicionarEmpresaAsync(empresa);

            return ParaOutputDto(empresa);
        }

        public async Task<EmpresaOutputDTO> AtualizarEmpresaAsync(int id, EmpresaInputDTO dto)
        {
            var empresa = await _empresaRepository.BuscarEmpresaPorIdAsync(id);
            
            if (empresa is null)
                throw new InvalidOperationException("Empresa não encontrada.");

            empresa.AtualizarEmpresa(
                dto.NomeEmpresa,
                dto.PlanoId,
                dto.CodigoStatus,
                dto.DataFimTeste,
                dto.DataVencimento,
                dto.SnAtivo);

            await _empresaRepository.AtualizarEmpresaAsync(empresa);

            return ParaOutputDto(empresa);
        }


        public async Task ExcluirEmpresaAsync(int id)
        {
            var empresa = await _empresaRepository.BuscarEmpresaPorIdAsync(id);

            if (empresa is null)
                throw new InvalidOperationException("Empresa não encontrada.");

            await _empresaRepository.ExcluirEmpresaAsync(id);
        }

        private static EmpresaOutputDTO ParaOutputDto(Empresa empresa) => new EmpresaOutputDTO
        {
            Id             = empresa.Id,
            NomeEmpresa    = empresa.NomeEmpresa,
            PlanoId        = empresa.PlanoId,
            NomePlano      = empresa.Plano?.NomePlano,
            CodigoStatus   = empresa.CodigoStatus,
            DataFimTeste   = empresa.DataFimTeste,
            DataVencimento = empresa.DataVencimento,
            SnAtivo        = empresa.SnAtivo,
            DataCriacao    = empresa.DataCriacao,
            DataAlteracao  = empresa.DataAlteracao,
        };
    }
}
