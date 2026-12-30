using BCrypt.Net;
using Kroma.Application.DTOs.Usuarios;
using Kroma.Application.Interfaces.Usuario.Services;
using Kroma.Domain.Entities.Usuarios;
using Kroma.Domain.Interfaces.Usuarios.Repositories;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Services.Usuarios
{
    public class UsuarioService : IUsuarioService
    {
        private readonly IUsuarioRepository _usuarioRepository;

        public UsuarioService(IUsuarioRepository usuarioRepository)
        {
            _usuarioRepository = usuarioRepository;
        }

        public async Task<IEnumerable<UsuarioOutputDto>> BuscarTodosUsuariosAsync()
        {
            var usuarios = await _usuarioRepository.BuscarTodosUsuariosAsync();
            return usuarios.Select(ParaOutputDto);
        }

        public async Task<UsuarioOutputDto?> BuscarUsuariosPorIdAsync(int id)
        {
            var usuario = await _usuarioRepository.BuscarUsuarioPorIdAsync(id);
            return usuario is null ? null : ParaOutputDto(usuario);
        }

        public async Task<UsuarioOutputDto?> BuscarUsuariosPorEmailAsync(string email)
        {
            var usuario = await _usuarioRepository.BuscarUsuarioPorEmail(email);

            return usuario is null ? null : ParaOutputDto(usuario);
        }

        public async Task<UsuarioOutputDto> AdicionarUsuariosAsync(UsuarioInputDto dto)
        {
            var usuarioExistente = await _usuarioRepository.BuscarUsuarioPorEmail(dto.Email);

            if (usuarioExistente is not null)
                throw new InvalidOperationException("Já existe um usuário cadastrado com este email.");

            var senha = BCrypt.Net.BCrypt.HashPassword(dto.SenhaHash);

            var usuario = new Usuario(
                dto.EmpresaId,
                dto.PerfilAcessoId,
                dto.NomeUsuario,
                dto.Email,
                senha,
                dto.CodigoIniciais,
                dto.NomeCargo,
                dto?.CodigoGithubId,
                dto?.NomeGithub,
                dto?.TokenGithub,
                dto?.UrlFoto,
                dto.SnAtivo);

            await _usuarioRepository.AdicionarUsuarioAsync(usuario);
            return ParaOutputDto(usuario);
        }

        public async Task<UsuarioOutputDto?> AtualizarUsuariosAsync(int id, UsuarioInputDto dto)
        {
            var usuarioExiste = await _usuarioRepository.BuscarUsuarioPorIdAsync(id);

            if (usuarioExiste is null)
                throw new InvalidOperationException("Usuário não localizado.");

            var senha = string.IsNullOrWhiteSpace(dto.SenhaHash) ? usuarioExiste.SenhaHash : BCrypt.Net.BCrypt.HashPassword(dto.SenhaHash);

            usuarioExiste.Atualizar(
                dto.EmpresaId,
                dto.PerfilAcessoId,
                dto.NomeUsuario,
                dto.Email,
                senha,
                dto.CodigoIniciais,
                dto.NomeCargo,
                dto?.CodigoGithubId,
                dto?.NomeGithub,
                dto?.TokenGithub,
                dto?.UrlFoto,
                dto.SnAtivo);

            await _usuarioRepository.AtualizarUsuarioAsync(usuarioExiste);
            return ParaOutputDto(usuarioExiste);
        }

        public async Task ExcluirUsuariosAsync(int id)
        {
            var usuarioExiste = await _usuarioRepository.BuscarUsuarioPorIdAsync(id);

            if (usuarioExiste is null)
                throw new InvalidOperationException("Usuário não localizado.");

            await _usuarioRepository.ExcluirUsuarioAsync(id);
        }

        private static UsuarioOutputDto ParaOutputDto(Usuario usuario) => new()
        {
            Id = usuario.Id,
            EmpresaId = usuario.EmpresaId,
            PerfilAcessoId = usuario.PerfilAcessoId,
            NomeUsuario = usuario.NomeUsuario,
            Email = usuario.Email,
            CodigoIniciais = usuario.CodigoIniciais,
            NomeCargo = usuario.NomeCargo,
            CodigoGithubId = usuario?.CodigoGithubId,
            NomeGithub = usuario?.NomeGithub,
            UrlFoto = usuario?.UrlFoto,
            SnAtivo = usuario.SnAtivo
        };
    }
}
