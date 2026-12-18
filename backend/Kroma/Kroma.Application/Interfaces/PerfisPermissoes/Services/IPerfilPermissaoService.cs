using Kroma.Application.DTOs.PerfisPermissoes;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Interfaces.PerfisPermissoes.Services
{
    public interface IPerfilPermissaoService
    {
        Task AdicionarPerfilPermissaoAsync(int perfilAcessoId, PerfilPermissaoInputDto dto);
    }
}
