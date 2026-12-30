using Kroma.Application.Interfaces.Auth.Services;
using Kroma.Application.Interfaces.Empresas.Services;
using Kroma.Application.Interfaces.PerfisAcesso.Services;
using Kroma.Application.Interfaces.PerfisPermissoes.Services;
using Kroma.Application.Interfaces.Permissoes.Services;
using Kroma.Application.Interfaces.Planos.Services;
using Kroma.Application.Interfaces.Usuario.Services;
using Kroma.Application.Services.Auth;
using Kroma.Application.Services.Empresas;
using Kroma.Application.Services.PerfisAcesso;
using Kroma.Application.Services.PerfisPermissoes;
using Kroma.Application.Services.Permissoes;
using Kroma.Application.Services.Planos.Services;
using Kroma.Application.Services.Usuarios;
using Kroma.Domain.Interfaces.Empresas.Repositories;
using Kroma.Domain.Interfaces.PerfisAcesso.Repositories;
using Kroma.Domain.Interfaces.PerfisPermissoes.Repositories;
using Kroma.Domain.Interfaces.Permissoes.Repositories;
using Kroma.Domain.Interfaces.Planos.Repositories;
using Kroma.Domain.Interfaces.RefreshTokens.Repositories;
using Kroma.Domain.Interfaces.Usuarios.Repositories;
using Kroma.Infra.Database.Conexao;
using Kroma.Infra.Repositories.Empresas;
using Kroma.Infra.Repositories.PerfisAcesso;
using Kroma.Infra.Repositories.PerfisPermissoes;
using Kroma.Infra.Repositories.Permissoes;
using Kroma.Infra.Repositories.Planos;
using Kroma.Infra.Repositories.RefreshTokens;
using Kroma.Infra.Repositories.Usuarios;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();

// Configurando conexão com o banco de dados
builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"));

});

builder.Services.AddHealthChecks()
    .AddDbContextCheck<AppDbContext>("postgres");

// Injeção de dependência para os repositórios
builder.Services.AddScoped<IPlanoRepository, PlanoRepository>();
builder.Services.AddScoped<IPerfilAcessoRepository, PerfilAcessoRepository>();
builder.Services.AddScoped<IPermissaoRepository, PermissaoRepository>();
builder.Services.AddScoped<IPerfilPermissaoRepository, PerfilPermissaoRepository>();
builder.Services.AddScoped<IEmpresaRepository, EmpresaRepository>();
builder.Services.AddScoped<IUsuarioRepository, UsuarioRepository>();
builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();

// Injeção de dependência para os services
builder.Services.AddScoped<IPlanoService, PlanoService>();
builder.Services.AddScoped<IPerfilAcessoService, PerfilAcessoService>();
builder.Services.AddScoped<IPermissaoService, PermissaoService>();
builder.Services.AddScoped<IPerfilPermissaoService, PerfilPermissaoService>();
builder.Services.AddScoped<IEmpresaService, EmpresaService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<IAuthService, AuthService>();

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var allowedOrigins = (builder.Configuration["Cors:AllowedOrigins"] ?? "http://localhost:3000")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var jwtSecret = builder.Configuration["Jwt:secret"]!;

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret))
        };
    });

var app = builder.Build();

// Aplica automaticamente apenas as migrations pendentes no PostgreSQL
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Kroma API v1");
        options.RoutePrefix = "swagger";
    });
}

app.UseHttpsRedirection();

app.UseCors("Frontend");

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.MapHealthChecks("/health");

app.Run();
