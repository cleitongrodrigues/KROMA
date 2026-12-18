using Kroma.Application.DTOs.PerfisPermissoes;
using Kroma.Application.Interfaces.PerfisPermissoes.Services;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.PerfisPermissoes
{
    [ApiController]
    [Route("api/PerfisAcesso/{perfilAcessoId}/permissoes")]
    public class PerfisPermissoesController : ControllerBase
    {
        private readonly IPerfilPermissaoService _perfilPermissaoService;

        public PerfisPermissoesController(IPerfilPermissaoService perfilPermissaoService)
        {
            _perfilPermissaoService = perfilPermissaoService;
        }

        [HttpPost]
        public async Task<IActionResult> AdicionarPerfilPermissao(int perfilAcessoId, [FromBody] PerfilPermissaoInputDto dto)
        {
            try
            {
                await _perfilPermissaoService.AdicionarPerfilPermissaoAsync(perfilAcessoId, dto);

                return NoContent();
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}