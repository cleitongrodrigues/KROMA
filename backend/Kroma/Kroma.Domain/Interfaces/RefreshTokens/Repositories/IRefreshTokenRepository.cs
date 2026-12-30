using Kroma.Domain.Entities.RefreshTokens;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Interfaces.RefreshTokens.Repositories
{
    public interface IRefreshTokenRepository
    {
        Task AdicionarTokenAsync(RefreshToken refreshToken);
        Task<RefreshToken?> BuscarPorTokenHashAsync(string tokenhash);
        Task AtualizarTokenAsync(RefreshToken refreshToken);
    }
}