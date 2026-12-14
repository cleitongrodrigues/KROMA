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
