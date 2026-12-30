using Kroma.Application.DTOs.Empresas;
using Kroma.Application.Interfaces.Empresas.Services;
using Kroma.Application.Services.Empresas;
using Kroma.Domain.Enums.Empresas;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.Empresas
{
    [ApiController]
    [Route("api/[controller]")]
    public class EmpresaController : ControllerBase
    {
        private readonly IEmpresaService _empresaService;

        public EmpresaController(IEmpresaService empresaService) 
        {
            _empresaService = empresaService;
        }

        [HttpGet]
        public async Task<IActionResult> BuscarEmpresas()
        {
            var empresas = await _empresaService.BuscarEmpresaAsync();

            return Ok(empresas);    
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> BuscarEmpresasPorId(int id)
        {
            var empresa = await _empresaService.BuscarEmpresaPorIdAsync(id);

            return empresa is null ? NotFound("Empresa não encontrada.") : Ok(empresa);
        }

        [HttpGet("status/{codigoStatus}")]
        public async Task<IActionResult> BuscarEmpresasPorCodigoStatus(StatusEnum codigoStatus)
        {
            var empresas = await _empresaService.BuscarEmpresaPorCodigoStatus(codigoStatus);
            return Ok(empresas);
        }

        [HttpPost]
        public async Task<IActionResult> CadastrarEmpresa([FromBody] EmpresaInputDTO dto)
        {
            try
            {
                var criada = await _empresaService.AdicionarEmpresaAsync(dto);

                return CreatedAtAction(nameof(BuscarEmpresasPorId), new { id = criada.Id }, criada);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> AtualizarEmpresa(int id, [FromBody] EmpresaInputDTO dto)
        {
            var empresa = await _empresaService.BuscarEmpresaPorIdAsync(id);

            if (empresa is null)
                return NotFound("Empresa não encontrada.");

            try
            {
                var atualizada = await _empresaService.AtualizarEmpresaAsync(id, dto);

                return Ok(atualizada);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPatch("{id}/inativar")]
        public async Task<IActionResult> InativarEmpresa(int id)
        {
            var empresa = await _empresaService.BuscarEmpresaPorIdAsync(id);

            if (empresa is null)
                return NotFound("Empresa não encontrada.");

            try
            {
                await _empresaService.ExcluirEmpresaAsync(id);

                return NoContent();
            }
            catch(InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}
