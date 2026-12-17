using Kroma.Application.DTOs.PerfisAcesso;
using Kroma.Application.Interfaces.PerfisAcesso.Services;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.PerfisAcesso
{
    [ApiController]
    [Route("api/[controller]")]
    public class PerfisAcessoController : ControllerBase
    {
        private readonly IPerfilAcessoService _perfilAcessoService;

        public PerfisAcessoController(IPerfilAcessoService perfilAcessoService)
        {
            _perfilAcessoService = perfilAcessoService;
        }

        [HttpGet]
        public async Task<IActionResult> BuscarPerfis()
        {
            var perfis = await _perfilAcessoService.BuscarTodosPerfisAcessoAsync();

            return Ok(perfis);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> BuscarPerfilPorId(int id)
        {
            var perfil = await _perfilAcessoService.BuscarPerfilAcessoPorIdAsync(id);

            return perfil is null ? NotFound("Perfil de acesso não encontrado.") : Ok(perfil);
        }

        [HttpGet("codigo/{codigoPerfil}")]
        public async Task<IActionResult> BuscarPerfilPorCodigo(string codigoPerfil)
        {
            var perfil = await _perfilAcessoService.BuscarPerfilAcessoPorCodigoAsync(codigoPerfil);

            return perfil is null ? NotFound("Perfil de acesso não encontrado.") : Ok(perfil);
        }

        [HttpPost]
        public async Task<IActionResult> AdicionarPerfil([FromBody] PerfilAcessoInputDto dto)
        {
            try
            {
                var criado = await _perfilAcessoService.AdicionarPerfilAcessoAsync(dto);

                return CreatedAtAction(nameof(BuscarPerfilPorId), new { id = criado.Id }, criado);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> AtualizarPerfil(int id, [FromBody] PerfilAcessoInputDto dto)
        {
            var perfil = await _perfilAcessoService.BuscarPerfilAcessoPorIdAsync(id);

            if (perfil is null)
                return NotFound("Perfil de acesso não encontrado.");

            try
            {
                var atualizado = await _perfilAcessoService.AtualizarPerfilAcessoAsync(id, dto);
                
                return Ok(atualizado);

            }
            catch (InvalidOperationException ex)
            { 
                return BadRequest(ex.Message);
            }
        }

       
        [HttpPatch("{id}/inativar")]
        public async Task<IActionResult> InativarPerfil(int id)
        {
            var perfil = await _perfilAcessoService.BuscarPerfilAcessoPorIdAsync(id);

            if (perfil is null)
                return NotFound("Perfil de acesso não encontrado.");

            try
            {
                await _perfilAcessoService.ExcluirPerfilAcessoAsync(id);

                return NoContent();
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}