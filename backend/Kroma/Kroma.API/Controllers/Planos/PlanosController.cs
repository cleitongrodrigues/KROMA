using Kroma.Application.DTOs.Planos;
using Kroma.Application.Interfaces.Planos.Services;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.Planos
{
    [ApiController]
    [Route("api/[controller]")]
    public class PlanosController : ControllerBase
    {
        private readonly IPlanoService _planoService;

        public PlanosController(IPlanoService planoService)
        {
            _planoService = planoService;
        }

        [HttpGet]
        public async Task<IActionResult> BuscarPlanos()
        {
            var planos = await _planoService.BuscarTodosPlanosAsync();

            return Ok(planos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> BuscarPlanoPorId(int id)
        {
            var plano = await _planoService.BuscarPlanoPorIdAsync(id);

            return plano is null ? NotFound("Plano não encontrado.") : Ok(plano);
        }

        [HttpGet("codigo/{codigoPlano}")]
        public async Task<IActionResult> BuscarPlanoPorCodigo(string codigoPlano)
        {
            var plano = await _planoService.BuscarPlanoPorCodigoAsync(codigoPlano);

            return plano is null ? NotFound("Plano não encontrado.") : Ok(plano);
        }

        [HttpPost]
        public async Task<IActionResult> AdicionarPlano([FromBody] PlanoInputDto dto)
        {
            try
            {
                var criado = await _planoService.AdicionarPlanoAsync(dto);

                return CreatedAtAction(nameof(BuscarPlanoPorId), new { id = criado.Id }, criado);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> AtualizarPlano(int id, [FromBody] PlanoInputDto dto)
        {
            try
            {
                var atualizado = await _planoService.AtualizarPlanoAsync(id, dto);

                return Ok(atualizado);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(ex.Message);
            }
        }

        // Usamos patch quando vamos atualizar parcialmente um recurso, neste caso, apenas o status do plano.
        [HttpPatch("{id}/inativar")]
        public async Task<IActionResult> InativarPlano(int id)
        {
            try
            {
                await _planoService.ExcluirPlanoAsync(id);

                return NoContent();
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(ex.Message);
            }
        }
    }
}
