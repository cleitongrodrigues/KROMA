using Kroma.Domain.Entities.PerfisPermissoes;
using Kroma.Domain.Interfaces.PerfisPermissoes.Repositories;
using Kroma.Domain.Entities.Permissoes;
using Kroma.Infra.Database.Conexao;
using Microsoft.EntityFrameworkCore;


namespace Kroma.Infra.Repositories.PerfisPermissoes
{
    public class PerfilPermissaoRepository : IPerfilPermissaoRepository
    {
        private readonly AppDbContext _context;
        public PerfilPermissaoRepository(AppDbContext context)
        {
            _context = context;
        }
        public async Task AdicionarPerfilPermissaoAsync(PerfilPermissao perfilPermissao)
        {
            await _context.PerfisPermissoes.AddAsync(perfilPermissao);
            await _context.SaveChangesAsync();
        }

        public async Task<PerfilPermissao?> BuscarPerfilPermissaoAsync(int perfilAcessoId, int permissaoId)
        {
            return await _context.PerfisPermissoes.FirstOrDefaultAsync(pp => pp.PerfilAcessoId == perfilAcessoId && pp.PermissaoId == permissaoId);
        }

        public async Task<IEnumerable<Permissao>> BuscarPermissoesPorPerfilAcessoIdAsync(int perfilAcessoId)
        {
            return await _context.PerfisPermissoes
                .Where(pp => pp.PerfilAcessoId == perfilAcessoId)
                .Join(_context.Permissao,
                      pp => pp.PermissaoId,
                      p => p.Id,
                      (pp, p) => p)
                .ToListAsync();
        }

        public async Task ExcluirPerfilPermissaoAsync(PerfilPermissao perfilPermissao)
        {
            _context.PerfisPermissoes.Remove(perfilPermissao);
            await _context.SaveChangesAsync();
        }
    }
}
