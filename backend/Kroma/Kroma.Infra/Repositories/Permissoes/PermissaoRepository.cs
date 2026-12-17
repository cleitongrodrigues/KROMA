using Kroma.Domain.Entities.Permissoes;
using Kroma.Domain.Interfaces.Permissoes.Repositories;
using Kroma.Infra.Database.Conexao;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Infra.Repositories.Permissoes
{
    public class PermissaoRepository : IPermissaoRepository
    {
        private readonly AppDbContext _context;

        public PermissaoRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task AdicionarPermissaoAsync(Permissao permissao)
        {
            await _context.Permissao.AddAsync(permissao);
            await _context.SaveChangesAsync();
        }

        public async Task AtualizarPermissaoAsync(Permissao permissao)
        {
            _context.Permissao.Update(permissao);
            await _context.SaveChangesAsync();
        }

        public async Task<Permissao?> BuscarPermissaoPorCodigoAsync(string codigoPermissao)
        {
            return await _context.Permissao.FirstOrDefaultAsync(p => p.CodigoPermissao == codigoPermissao);        
        }

        public async Task<Permissao?> BuscarPermissaoPorIdAsync(int id)
        {
            return await _context.Permissao.FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<Permissao>> BuscarTodasPermissoesAsync()
        {
            return await _context.Permissao.ToListAsync();
        }

        public async Task ExcluirPermissaoAsync(int id)
        {
            var permissao = await BuscarPermissaoPorIdAsync(id);

            if (permissao is null) 
                return;

            if (permissao is not null)
            {
                _context.Permissao.Remove(permissao);
                await _context.SaveChangesAsync();
            }
        }
    }
}
