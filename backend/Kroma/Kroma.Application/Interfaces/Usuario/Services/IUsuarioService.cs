using Kroma.Application.DTOs.Usuarios;
using Kroma.Domain.Entities.Usuarios;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Interfaces.Usuario.Services
{
    public interface IUsuarioService
    {
        Task<IEnumerable<UsuarioOutputDto>> BuscarTodosUsuariosAsync();
        Task<UsuarioOutputDto?> BuscarUsuariosPorIdAsync(int id);
        Task<UsuarioOutputDto?> BuscarUsuariosPorEmailAsync(string email);
        Task<UsuarioOutputDto> AdicionarUsuariosAsync(UsuarioInputDto dto);
        Task<UsuarioOutputDto?> AtualizarUsuariosAsync(int id, UsuarioInputDto dto);
        Task ExcluirUsuariosAsync(int id);
    }
}