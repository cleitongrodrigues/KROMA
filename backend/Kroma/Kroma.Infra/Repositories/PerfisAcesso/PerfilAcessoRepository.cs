using Kroma.Domain.Entities.PerfisAcesso;
using Kroma.Domain.Interfaces.PerfisAcesso.Repositories;
using Kroma.Infra.Database.Conexao;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Repositories.PerfisAcesso
{
    public class PerfilAcessoRepository : IPerfilAcessoRepository
    {
        private readonly AppDbContext _context;
        public PerfilAcessoRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task AdicionarPerfilAcessoAsync(PerfilAcesso perfilAcesso)
        {
            _context.PerfisAcesso.Add(perfilAcesso);
            await _context.SaveChangesAsync();
        }

        public async Task AtualizarPerfilAcessoAsync(PerfilAcesso perfilAcesso)
        {
            _context.PerfisAcesso.Update(perfilAcesso);
            await _context.SaveChangesAsync();
        }

        public async Task<PerfilAcesso?> BuscarPerfilAcessoPorCodigoAsync(string codigoPerfil)
        {
            return await _context.PerfisAcesso.FirstOrDefaultAsync(p => p.CodigoPerfil == codigoPerfil);
        }

        public async Task<PerfilAcesso?> BuscarPerfilAcessoPorIdAsync(int id)
        {
            return await _context.PerfisAcesso.FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<PerfilAcesso>> BuscarTodosPerfisAcessoAsync()
        {
            return await _context.PerfisAcesso.ToListAsync();
        }

        public async Task ExcluirPerfilAcessoAsync(int id)
        {
            var perfilAcesso = await _context.PerfisAcesso.FindAsync(id);

            if (perfilAcesso is null) return;

            perfilAcesso.Inativar();

            await _context.SaveChangesAsync();
        } 
    }
}
