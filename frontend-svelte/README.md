# frontend-svelte

App SvelteKit com **Effect-TS**, **Tailwind CSS v4**, **DaisyUI v5** e **SQLite** server-side.

## Requisitos

- Node.js `^20.19`, `^22.12` ou `>=24` (recomendado: Node 24+)
- npm 10+

## Instalação

```bash
cd frontend-svelte
npm install
cp .env.example .env   # opcional — padrão: local.db
npm run db:push        # cria tabela todos no SQLite
```

## Desenvolvimento

```bash
npm run dev
```

Abra http://localhost:5173

## Build

```bash
npm run build
npm run preview
```

Usa `@sveltejs/adapter-node` (SQLite com `better-sqlite3` exige runtime Node.js).

## Banco de dados

| Comando | Função |
|---------|--------|
| `npm run db:push` | Aplica o schema Drizzle em `local.db` |
| `npm run db:studio` | Abre o Drizzle Studio para inspecionar dados |

Variável de ambiente (`.env`):

```
DATABASE_URL=local.db
```

O arquivo `*.db` é ignorado pelo git.

## Stack

| Pacote | Função |
|--------|--------|
| `@sveltejs/kit` + Svelte 5 | Framework full-stack |
| `effect` v4 | Programas tipados, serviços (`Context.Service`) e camadas |
| `svelte-effect-runtime` | Integração Effect ↔ SvelteKit (remote functions, `yield*`) |
| `drizzle-orm` + `better-sqlite3` | Persistência SQLite no servidor |
| `tailwindcss` + `daisyui` | Estilização e componentes UI |

## Lista de todos

A página inicial é uma lista de tarefas com CRUD server-side:

- **`listTodos`** — `Query` que lista todos do SQLite
- **`createTodo`** — `Command` para adicionar
- **`toggleTodo`** — `Command` para marcar/desmarcar
- **`deleteTodo`** — `Command` para excluir

Fluxo:

1. [`src/lib/server/db/`](src/lib/server/db/) — schema Drizzle + cliente SQLite
2. [`src/lib/effect/todos.ts`](src/lib/effect/todos.ts) — `TodoService` Effect
3. [`src/routes/todos.remote.ts`](src/routes/todos.remote.ts) — remote functions
4. [`src/routes/+page.svelte`](src/routes/+page.svelte) — UI DaisyUI com `yield*`

## Estrutura

```
frontend-svelte/
├── drizzle.config.ts
├── .env.example
├── local.db                 # gerado localmente (gitignored)
└── src/
    ├── hooks.server.ts
    ├── lib/
    │   ├── effect/todos.ts
    │   └── server/db/
    │       ├── schema.ts
    │       └── client.ts
    └── routes/
        ├── +page.svelte
        └── todos.remote.ts
```

## Backend existente

O backend de streams em [`../backend-new`](../backend-new/) roda na porta **3001**. Pode ser conectado depois via proxy Vite ou `fetch` em remote functions.
