using Kroma.Domain.Entities.Empresas;
using Kroma.Domain.Enums.Empresas;
using Kroma.Domain.Interfaces.Empresas.Repositories;
using Kroma.Infra.Database.Conexao;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Repositories.Empresas
{
    public class EmpresaRepository : IEmpresaRepository
    {
        private readonly AppDbContext _context;

        public EmpresaRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Empresa>> BuscarEmpresaAsync()
        {
            return await _context.Empresas
                .Include(p => p.Plano)
                .ToListAsync();
        }

        public async Task<Empresa?> BuscarEmpresaPorIdAsync(int id)
        {
            return await _context.Empresas
                .Include(p => p.Plano)
                .FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<Empresa>> BuscarEmpresaPorCodigoStatus(StatusEnum CodigoStatus)
        {
            return await _context.Empresas
                .Include(p => p.Plano)
                .Where(p => p.CodigoStatus == CodigoStatus)
                .ToListAsync();
        }

        public async Task AdicionarEmpresaAsync(Empresa empresa)
        {
            await _context.Empresas.AddAsync(empresa);
            await _context.SaveChangesAsync();
        }

        public async Task AtualizarEmpresaAsync(Empresa empresa)
        {
            _context.Empresas.Update(empresa);
            await _context.SaveChangesAsync();
        }

        public async Task ExcluirEmpresaAsync(int id)
        {
            var empresa = await _context.Empresas.FindAsync(id);

            if (empresa is null) return;

            empresa.InativarEmpresa();

            await _context.SaveChangesAsync();
        }
    }
}
