using Kroma.Application.DTOs.Usuarios;
using Kroma.Application.Interfaces.Usuario.Services;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.Usuarios
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsuarioController : ControllerBase
    {
        private readonly IUsuarioService _usuarioService;

        public UsuarioController(IUsuarioService usuarioService)
        {
            _usuarioService = usuarioService;
        }

        [HttpGet]
        public async Task<IActionResult> BuscarTodosUsuarios()
        {
            var usuarios = await _usuarioService.BuscarTodosUsuariosAsync();

            return usuarios is null ? NotFound("Não foi encontrado nenhum usuário.") : Ok(usuarios);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> BuscarUsuarioPorId(int id)
        {
            var usuario = await _usuarioService.BuscarUsuariosPorIdAsync(id);

            return usuario is null ? NotFound("Usuário não encontrado.") : Ok(usuario);
        }

        [HttpGet("email/{email}")]
        public async Task<IActionResult> BuscarUsuarioPorEmail(string email)
        {
            var usuario = await _usuarioService.BuscarUsuariosPorEmailAsync(email);

            return usuario is null ? NotFound("Usuário não encontrado.") : Ok(usuario);
        }

        [HttpPost]
        public async Task<IActionResult> CadastrarUsuario([FromBody] UsuarioInputDto dto)
        {
            try
            {
                var criado = await _usuarioService.AdicionarUsuariosAsync(dto);

                return CreatedAtAction(nameof(BuscarUsuarioPorId), new { id = criado.Id}, criado);
            } catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> AtualizarUsuario(int id, [FromBody] UsuarioInputDto dto)
        {
            try
            {
                var atualizado = await _usuarioService.AtualizarUsuariosAsync(id, dto);

                return Ok(atualizado);
            } catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPatch("{id}/inativar")]
        public async Task<IActionResult> DeletarUsuario(int id)
        {
            try
            {
                await _usuarioService.ExcluirUsuariosAsync(id);

                return NoContent();
            } catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}