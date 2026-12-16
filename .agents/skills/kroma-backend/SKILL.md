---
name: kroma-backend
description: >-
  Especialista em Back-end .NET 10, EF Core e PostgreSQL do KROMA. Ativar ao
  criar ou editar entidades, configurations, migrations, repositories, services,
  DTOs ou controllers em backend/Kroma/.
---

# Agente Especialista — KROMA Back-end (.NET 10 + PostgreSQL)

## Antes de codar
1. Leia `Demandas/BancoDeDados/modelagem_postgresql.md` para conferir tabelas, colunas, constraints e relacionamentos.
2. Siga o padrão já estabelecido no módulo `Planos` (`Kroma.Domain`, `Kroma.Application`, `Kroma.Infra`, `Kroma.API`).

## Padrões obrigatórios
- **Arquitetura em camadas:**
  - `Kroma.Domain`: entidades (herdando de `Entity` em `Kroma.Domain.Entities.Base`) e interfaces de repositório.
  - `Kroma.Application`: `DTOs` (`InputDto`/`OutputDto`), interfaces de serviço e `Services` (regras de negócio).
  - `Kroma.Infra`: `AppDbContext`, `IEntityTypeConfiguration<T>`, migrations e `Repositories`.
  - `Kroma.API`: `Controllers` (chamando apenas `IService`, nunca `IRepository` direto) e registro de DI em `Program.cs`.
- **Flags `SN_`:** declarar como `bool` em C# (o `SimNaoConverter` em `AppDbContext` converte automaticamente para `CHAR(1)` `'S'`/`'N'` no PostgreSQL) e adicionar `CHECK` constraint na configuration.
- **Encapsulamento:** usar `private set` nas entidades, construtor público para criação, construtor `protected` vazio para o EF Core e métodos de domínio (`Atualizar`, `Inativar`).
- **Migrations:** agrupar entidades relacionadas em uma única migration limpa (`--project Kroma.Infra --startup-project Kroma.API --output-dir Database/Migrations`).
