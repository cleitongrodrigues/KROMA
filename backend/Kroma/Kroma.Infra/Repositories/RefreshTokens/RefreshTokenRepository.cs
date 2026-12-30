using Kroma.Domain.Entities.RefreshTokens;
using Kroma.Domain.Interfaces.RefreshTokens.Repositories;
using Kroma.Infra.Database.Conexao;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Repositories.RefreshTokens
{
    public class RefreshTokenRepository : IRefreshTokenRepository
    {
        private readonly AppDbContext _context;

        public RefreshTokenRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<RefreshToken?> BuscarPorTokenHashAsync(string tokenhash)
        {
            return await _context.RefreshTokens
                .Include(u => u.Usuario)
                .FirstOrDefaultAsync(t => t.TokenHash == tokenhash);
        }

        public async Task AdicionarTokenAsync(RefreshToken refreshToken)
        {
            await _context.RefreshTokens.AddAsync(refreshToken);
            await _context.SaveChangesAsync();
        }

        public async Task AtualizarTokenAsync(RefreshToken refreshToken)
        {
            _context.RefreshTokens.Update(refreshToken);
            await _context.SaveChangesAsync();
        }

    }
}