# AGENTS.md — Guia de Contexto para Agentes (`offPort`)

Este documento orienta agentes de IA e desenvolvedores que forem analisar, manter ou evoluir o repositório **offPort**.

## Visão Geral
O **offPort** é um sistema desktop **offline-first** para controle de acesso e gestão de portaria de condomínios. Ele empacota um frontend **Quasar v2 (Vue 3 + TypeScript)** dentro do **Electron 27**, que inicia internamente um servidor HTTP **Express 4** (`127.0.0.1:8080`) conectado a um banco **SQLite 3** via **Sequelize 6**.

> **Documentação detalhada em `docs/`:**
> - [docs/arquitetura.md](./docs/arquitetura.md) — Arquitetura, diagramas de fluxo, mapa de pastas e matriz completa dos módulos.
> - [docs/banco-de-dados.md](./docs/banco-de-dados.md) — DER em Mermaid (12 tabelas), migrations, seeders e convenções de schema.
> - [docs/api.md](./docs/api.md) — Catálogo completo das rotas Express, autenticação Bearer, permissões e payloads.
> - [docs/checklist.md](./docs/checklist.md) — Checklist técnico (`P0`–`P3`) com histórico de correções e validações.
> - [docs/checklist-ui-ux.md](./docs/checklist-ui-ux.md) — Checklist de UI/UX, design system, responsividade e acessibilidade.

---

## Stack Principal
| Camada | Tecnologia | Versão (`package.json`) |
| --- | --- | --- |
| Frontend | Quasar Framework + Vue 3 + Vue Router | `quasar ^2.6.0`, `vue ^3.0.0`, `@quasar/app-webpack ^3.0.0` |
| Desktop | Electron + electron-packager | `electron ^27.1.0`, `electron-packager ^17.1.1` |
| Backend | Express + CORS + Axios + Nodemailer | `express ^4.18.2`, `cors ^2.8.5`, `axios ^1.2.1`, `nodemailer ^11.4.0` |
| Banco / ORM | SQLite 3 + Sequelize + Sequelize CLI | `sqlite3 ^5.1.6`, `sequelize ^6.35.0`, `sequelize-cli ^6.6.2` |
| Segurança / Hash | bcrypt + HMAC-SHA256 (`crypto`) + dotenv | `bcrypt ^5.1.1`, `dotenv ^16.3.1` |
| Testes | Node Test Runner + Playwright Test | `@playwright/test ^1.66.1` |
| Linguagem / Lint | TypeScript + ESLint | `typescript ^5.2.2`, `eslint ^8.53.0` |

---

## Mapa do Repositório
```text
offport/
├── database/                  # Sequelize CLI: config, 9 migrations, 4 seeders (com down) e hash util
├── docs/                      # Documentação técnica e checklists
├── public/                    # Ícones e assets estáticos públicos
├── src/                       # Frontend Quasar (Vue 3 + TS)
│   ├── boot/axios.ts          # Instância Axios com interceptor Bearer + tratamento 401
│   ├── components/            # comp-toolbar (header + sidebar responsiva) e comp-menu-toolbar
│   ├── css/                   # app.scss (light/dark, responsivo) e quasar.variables.scss
│   ├── enum/                  # tipo-usuario-enum.ts (1 = Controlador, 2 = Síndico)
│   ├── interfaces/            # Interfaces do frontend
│   ├── layouts/               # layout-deslogado.vue e layout-padrao.vue
│   ├── pages/                 # login, dashboard, visitantes, prestadores, recebidos, reservas,
│   │                          # moradores, garagem, ocorrencias, perfil, condominio, controladores,
│   │                          # configuracoes e error-not-found
│   ├── router/                # index.ts (guardas beforeEach por auth/perfil) e routes.ts
│   ├── services/              # login/, visitantes/, usuarios/, dominio/
│   └── utils/                 # LocalStorage, loading/notify
├── src-backend/               # API Express embarcada no Electron (127.0.0.1:8080)
│   ├── app_server.ts          # Bootstrap do Express + iniciarServidor() assíncrono
│   ├── domain/                # Controllers e services (login/, usuario/, visitante/)
│   ├── interfaces/            # Interfaces TS por entidade
│   ├── middlewares/           # auth-middleware.ts (autenticar + autorizarPerfis)
│   ├── models/                # 12 Models Sequelize (com data_criacao ISO dinâmica)
│   ├── route/                 # index.routes.ts + 12 arquivos de rota
│   ├── schemas/               # Camada de acesso a dados (login, usuario, visitante)
│   └── util/                  # db.ts (suporta DB_STORAGE_PATH) e auth-token.ts (HMAC-SHA256)
├── src-electron/              # Processo principal Electron (cópia de db.sqlite para userData em prod)
├── tests/                     # Testes automatizados
│   ├── unit/                  # Testes unitários (node --test)
│   └── e2e/                   # Suíte E2E completa com Playwright (offport.spec.ts)
├── playwright.config.ts       # Configuração Playwright (outputDir em os.tmpdir())
├── package.json               # Scripts e dependências
└── quasar.config.js           # Quasar, Webpack env (API_URL, PORTA_EXPRESS, SALT) e Electron
```

---

## Comandos Úteis
Gerenciador de pacotes oficial: **Yarn** (`yarn.lock`).

### Desenvolvimento, Build e Qualidade
```bash
# Instalar dependências
yarn

# Iniciar app em modo desenvolvimento (Quasar :9000 + Express :8080 + Electron)
yarn dev

# Build de produção Electron (roda migrations, limpa cache Quasar e empacota)
yarn build

# Lint e checagem de tipos
yarn lint
yarn typecheck

# Testes automatizados (unitários + E2E Playwright — requer yarn dev rodando para E2E)
yarn test:unit
yarn test:e2e
```

### Banco de Dados (Sequelize CLI)
```bash
yarn db:init       # Migrations + seeders
yarn db:migrate    # Apenas migrations pendentes
yarn db:seed       # Apenas seeders
yarn db:undo       # Reverte última migration
yarn db:undo:all   # Reverte todas as migrations
```

---

## Convenções do Projeto
- **Idioma de domínio:** arquivos, rotas, tabelas, colunas e variáveis em **português** (`visitante`, `recebido`, `ocorrencia`, `data_criacao`).
- **Nomenclatura de arquivos:** `kebab-case` com sufixo de papel (`*-page.vue`, `*-controller.ts`, `*-service.ts`, `*-schema.ts`, `*-model.ts`, `*-route.ts`).
- **Estilo (`.eslintrc.cjs`):** 2 espaços, aspas simples (`'`) inclusive em atributos HTML no Vue, sem ponto e vírgula, espaço antes de `(` em funções, sem trailing comma, componentes em `kebab-case` e props em `snake_case`.
- **Segurança obrigatória:**
  - Todas as rotas de negócio exigem `autenticarMiddleware` (Bearer token HMAC-SHA256).
  - Rotas administrativas (`/usuario`, `/usuario/:id/*`, `PUT /condominio/:id`, `/configuracao/*`) exigem `autorizarPerfisMiddleware([2])` (Síndico).
  - Nunca retornar `senha` ou `smtp_pass` em respostas HTTP.
  - Nunca usar `{ returning: true }` em `Model.update()` (não suportado no SQLite — usar `update` + `findByPk`).
- **Banco e testes:** `db.sqlite` está no `.gitignore`. Os testes E2E em `tests/e2e/offport.spec.ts` criam e removem seu próprio usuário admin temporário (`e2e_sindico_tmp`), preservando os dados e senhas locais.
