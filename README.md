# KROMA
KROMA (Kanban, Regras, Operação, Métricas e Automação) — Gestão de tarefas configurável por domínio com automação de fluxo integrada a branches e Pull Requests do GitHub.

## Docker (PostgreSQL + API .NET)

Requisitos: Docker Desktop.

Para subir o banco **PostgreSQL** (`localhost:5432`) e a **API .NET** (`http://localhost:5000`) juntos:

```bash
docker compose up --build -d
```

Comandos úteis:
- **Ver logs da API:** `docker compose logs -f api`
- **Subir apenas o PostgreSQL** (para debugar a API pelo Visual Studio): `docker compose up -d postgres`
- **Parar e remover os containers:** `docker compose down`

### Conexão com o banco (DBeaver / pgAdmin)
- **Host:** `localhost`
- **Port:** `5432`
- **Database:** `Kroma`
- **Username:** `postgres`
- **Password:** `postgres`

## Front-end (Next.js)

```bash
cd frontend/kroma
npm install
npm run dev
```

Acesse `http://localhost:3000`.

## Executar localmente (Protótipo)

Requisitos: Node.js 20 ou superior e npm.

```bash
cd Prototipo
npm install
npm run dev
```

Abra o endereço exibido pelo Vite (normalmente `http://localhost:5173`).

Para validar a versão de produção:

```bash
cd Prototipo
npm run build
npm run preview
```

## Trabalhando com Agentes de IA

O repositório já possui regras e especialistas configurados para **Antigravity** e **VS Code** (`AGENTS.md`, `.github/copilot-instructions.md` e `.agents/skills/`):

- **Uso normal:** basta pedir a tarefa no chat (ex.: *"Faça a Tarefa 10"* ou *"Crie a tela de Planos"*). O agente ativa automaticamente o especialista certo (`kroma-frontend`, `kroma-backend` ou `kroma-revisor`) sob demanda.
- **`/teamwork`:** digite `/teamwork` antes do pedido quando a demanda for grande ou envolver várias áreas ao mesmo tempo (ex.: back-end + front-end + revisão). O agente principal coordena múltiplos agentes trabalhando em paralelo.
- **`/plan`:** digite `/plan` antes do pedido quando quiser alinhar um plano passo a passo antes de começar a codar.
