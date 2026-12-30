using Kroma.Domain.Entities.Usuarios;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Interfaces.Usuarios.Repositories
{
    public interface IUsuarioRepository
    {
        Task<IEnumerable<Usuario>> BuscarTodosUsuariosAsync();
        Task<Usuario?> BuscarUsuarioPorIdAsync(int id);
        Task<Usuario?> BuscarUsuarioPorEmail(string email);
        Task AdicionarUsuarioAsync(Usuario usuario);
        Task AtualizarUsuarioAsync(Usuario usuario);
        Task ExcluirUsuarioAsync(int id);
    }
}