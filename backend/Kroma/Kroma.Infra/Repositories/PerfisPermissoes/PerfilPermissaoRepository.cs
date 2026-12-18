using Kroma.Domain.Entities.PerfisPermissoes;
using Kroma.Domain.Interfaces.PerfisPermissoes.Repositories;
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
            _context.PerfisPermissoes.Add(perfilPermissao);
            await _context.SaveChangesAsync();
        }
    }
}
