using Kroma.Application.DTOs.Auth;
using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.Interfaces.Auth.Services
{
    public interface IAuthService
    {
        Task<LoginOutputDto> LoginAsync(LoginInputDto dto);
    }
}