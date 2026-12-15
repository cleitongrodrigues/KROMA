using Kroma.Domain.Entities.Planos;
using Kroma.Domain.Interfaces.Planos.Repositories;
using Kroma.Infra.Database.Conexao;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Repositories.Planos
{
    public class PlanoRepository : IPlanoRepository
    {
        private readonly AppDbContext _context;

        public PlanoRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task AdicionarPlanoAsync(Plano plano)
        {
            await _context.Planos.AddAsync(plano);
            await _context.SaveChangesAsync();
        }

        public async Task AtualizarPlanoAsync(Plano plano)
        {
            _context.Planos.Update(plano);
            await _context.SaveChangesAsync();
        }

        public async Task<Plano?> BuscarPlanoPorCodigoAsync(string codigoPlano)
        {
            return await _context.Planos.FirstOrDefaultAsync(p => p.CodigoPlano == codigoPlano);
        }

        public async Task<Plano?> BuscarPlanoPorIdAsync(int id)
        {
            return await _context.Planos.FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<Plano>> BuscarTodosPlanosAsync()
        {
            return await _context.Planos.ToListAsync();
        }

        public async Task ExcluirPlanoAsync(int id)
        {
            var plano = await _context.Planos.FindAsync(id);

            if (plano is null) return;

            plano.Inativar();

            await _context.SaveChangesAsync();
        }
    }
}
