using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Auth
{
    public   class LoginInputDto
    {
        public string Email { get; set; } = string.Empty;
        public string Senha { get; set; } = string.Empty;
    }
}