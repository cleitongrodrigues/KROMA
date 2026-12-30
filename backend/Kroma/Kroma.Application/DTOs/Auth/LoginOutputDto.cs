using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Application.DTOs.Auth
{
    public class LoginOutputDto
    {
        public string Token { get; set; } = string.Empty;
        public string RefreshToken { get; set; } = string.Empty;
        public DateTime Expiracao { get; set; }
    }
}