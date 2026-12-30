using Kroma.Application.DTOs.Auth;
using Kroma.Application.Interfaces.Auth.Services;
using Kroma.Domain.Entities.RefreshTokens;
using Kroma.Domain.Interfaces.PerfisPermissoes.Repositories;
using Kroma.Domain.Interfaces.RefreshTokens.Repositories;
using Kroma.Domain.Interfaces.Usuarios.Repositories;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace Kroma.Application.Services.Auth
{
    public class AuthService : IAuthService
    {
        private readonly IUsuarioRepository _usuarioRepository;
        private readonly IPerfilPermissaoRepository _perfilPermissaoRepository;
        private readonly IRefreshTokenRepository _refreshTokenRepository;
        private readonly IConfiguration _configuration;

        public AuthService(IUsuarioRepository         usuarioRepository,
                           IPerfilPermissaoRepository perfilPermissaoRepository,
                           IRefreshTokenRepository    refreshTokenRepository,
                           IConfiguration             configuration)
        {
            _usuarioRepository         = usuarioRepository;
            _perfilPermissaoRepository = perfilPermissaoRepository;
            _refreshTokenRepository    = refreshTokenRepository;
            _configuration             = configuration;
        }

        public async Task<LoginOutputDto> LoginAsync(LoginInputDto dto)
        {
            var usuario = await _usuarioRepository.BuscarUsuarioPorEmail(dto.Email);

            if (usuario is null || !usuario.SnAtivo)
                throw new UnauthorizedAccessException("Email ou senha incorretos.");

            var senhaValida = BCrypt.Net.BCrypt.Verify(dto.Senha, usuario.SenhaHash);

            if (!senhaValida)
                throw new UnauthorizedAccessException("Email ou senha incorretos.");

            var permissoes = await _perfilPermissaoRepository.BuscarPermissoesPorPerfilAcessoIdAsync(usuario.PerfilAcessoId);

            // Crachás
            var claims = new List<Claim>
            {
                new(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
                new(JwtRegisteredClaimNames.Email, usuario.Email),
                new("nome", usuario.NomeUsuario),
                new("empresaId", usuario.EmpresaId.ToString()),
                new("perfilId", usuario.PerfilAcessoId.ToString()),
            };

            foreach (var permissao in permissoes)
            {
                claims.Add(new Claim("permissao", permissao.CodigoPermissao));
            }

            var secret = _configuration["Jwt:Secret"]!;

            var minutos = int.Parse(_configuration["Jwt:ExpiracaoMinutos"] ?? "60");

            var expiracao = DateTime.UtcNow.AddMinutes(minutos);

            var chave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));

            var credenciais = new SigningCredentials(chave, SecurityAlgorithms.HmacSha256);

            var tokenJwt = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: expiracao,
                signingCredentials: credenciais
            );

            var tokenString = new JwtSecurityTokenHandler().WriteToken(tokenJwt);

            var refreshTokenPuro = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

            var refreshTokenHash = GerarSha256(refreshTokenPuro);

            var refreshToken = new RefreshToken(
                usuario.Id,
                refreshTokenHash,
                DateTime.UtcNow.AddDays(7),
                snRevogado: false
            );

            await _refreshTokenRepository.AdicionarTokenAsync(refreshToken);

            return new LoginOutputDto
            {
                Token = tokenString,
                RefreshToken = refreshTokenPuro,
                Expiracao = expiracao
            };
        }

        private static string GerarSha256(string texto)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(texto));
            return Convert.ToBase64String(bytes);
        }
    }
}