using Kroma.Application.DTOs.Auth;
using Kroma.Application.Interfaces.Auth.Services;
using Microsoft.AspNetCore.Mvc;

namespace Kroma.API.Controllers.Auth
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost]
        public async Task<IActionResult> Login([FromBody] LoginInputDto dto)
        {
            try
            {
                var logado = await _authService.LoginAsync(dto);

                return Ok(logado);
            } catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ex.Message);
            }
        }
    }
}