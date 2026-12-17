using Kroma.Application.DTOs.Permissoes;
using Kroma.Application.Interfaces.Permissoes.Services;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.Permissoes
{
    [ApiController]
    [Route("api/[controller]")]
    public class PermissaoController : ControllerBase
    {
        private readonly IPermissaoService _permissaoService;

        public PermissaoController(IPermissaoService permissaoService)
        {
            _permissaoService = permissaoService;
        }

        [HttpGet]
        public async Task<IActionResult> BuscarPermissoes()
        {
            var permissoes = await _permissaoService.BuscarTodasPermissoesAsync();

            return Ok(permissoes);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> BuscarPermissaoPorId(int id)
        {
            var permissao = await _permissaoService.BuscarPermissaoPorIdAsync(id);

            return permissao is null ? NotFound("Permissão não encontrada.") : Ok(permissao);
        }

        [HttpPost]
        public async Task<IActionResult> AdicionarPermissao([FromBody] PermissaoInputDto dto)
        {
            try
            {
                var criado = await _permissaoService.AdicionarPermissaoAsync(dto);

                return CreatedAtAction(nameof(BuscarPermissaoPorId), new { id = criado.Id }, criado);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> AtualizarPermissao(int id, [FromBody] PermissaoInputDto dto)
        {
            try
            {
                var atualizado = await _permissaoService.AtualizarPermissaoAsync(id, dto);

                return atualizado is null ? NotFound("Permissão não encontrada.") : Ok(atualizado);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletarPermissao(int id)
        {
            try
            {
                await _permissaoService.ExcluirPermissaoAsync(id);

                return Ok("Permissão excluída com sucesso.");
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(ex.Message);
            }
        }
    }
}
