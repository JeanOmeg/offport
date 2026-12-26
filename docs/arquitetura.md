# Arquitetura do Sistema — `offPort`

Este documento descreve a arquitetura atual do **offPort**, o fluxo de autenticação e comunicação entre camadas, e o status de todos os módulos.

---

## 1. Visão Geral da Arquitetura

O **offPort** utiliza uma arquitetura **desktop offline-first**: o processo principal do **Electron** prepara o banco SQLite gravável (em `userData` no app empacotado), aguarda a inicialização do servidor **Express** embarcado em `127.0.0.1:8080` e carrega a SPA **Quasar (Vue 3 + TypeScript)**, que se comunica com a API via `axios` autenticado com token Bearer.

```mermaid
flowchart LR
  subgraph Electron["Processo Electron (Desktop)"]
    Main["electron-main.ts (Main Process)"]
    Renderer["BrowserWindow (Quasar + Vue 3 SPA)"]
    Express["app_server.ts (Express 127.0.0.1:8080)"]
  end

  subgraph Data["Persistência e Serviços"]
    Seq["Sequelize 6 (12 Models + Transações)"]
    DB["db.sqlite (Dev: ./db.sqlite | Prod: userData)"]
    SMTP["Servidor SMTP opcional (Nodemailer)"]
  end

  Main -->|"await iniciarServidor()"| Express
  Main -->|"ready-to-show -> loadURL()"| Renderer
  Renderer -->|"HTTP/JSON + Bearer Token (Axios)"| Express
  Express -->|"Auth/Role Middleware -> Routes/Services"| Seq
  Seq -->|"SQLite"| DB
  Express -.->|"Backup por e-mail (se online)"| SMTP
```

---

## 2. Fluxo de Autenticação e Autorização

```mermaid
sequenceDiagram
  actor User as Usuário (Síndico / Controlador)
  participant UI as Quasar SPA (login-page + router)
  participant Axios as Axios Interceptor
  participant API as Express (127.0.0.1:8080)
  participant DB as SQLite (db.sqlite)

  User->>UI: Informa login e senha
  UI->>API: POST /login { login, senha }
  API->>DB: SELECT * FROM usuario WHERE login = ?
  DB-->>API: Registro com hash bcrypt
  API->>API: bcrypt.compare() + gerarToken(HMAC-SHA256)
  API->>DB: INSERT INTO login (auditoria)
  API-->>UI: 200 OK { id, id_tipo_usuario, id_usuario, login, nome, token }
  UI->>UI: setLoginStorage() grava sessão no LocalStorage
  UI->>UI: router.push('/dashboard')
  UI->>Axios: Requisições subsequentes
  Axios->>API: Authorization: Bearer <token>
  API->>API: autenticarMiddleware + autorizarPerfisMiddleware([2])
  API-->>UI: 200 OK (ou 401 -> limpa sessão e redireciona para /)
```

---

## 3. Camadas do Projeto

### 3.1. Electron (`src-electron/electron-main.ts`)
- Garante instância única (`app.requestSingleInstanceLock()`), bloqueia popups (`setWindowOpenHandler`) e navegação externa (`will-navigate`), configura `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true` e aplica CSP via `onHeadersReceived`.
- Em produção (`app.isPackaged`), copia `db.sqlite` de `process.resourcesPath` para `app.getPath('userData')` se ainda não existir, injeta `DB_STORAGE_PATH` e executa migrações de runtime + `PRAGMA foreign_keys = ON` + `WAL` antes de abrir a janela.
- Aguarda `await iniciarServidor()` (idempotente) antes de criar a janela, exibe `dialog.showErrorBox` em caso de falha e executa graceful shutdown (`fecharServidor()`) em `before-quit`.
- `quasar.config.js` usa `vueRouterMode: 'hash'` no modo Electron para compatibilidade total com `file://`.

### 3.2. Frontend (`src/`)
- **Design System:** paleta de alto contraste com suporte nativo a **Modo Claro / Modo Escuro** (`$q.dark`, persistido em `LocalStorage`), cards `.offport-card`, modais responsivos `.offport-dialog-card` (`max-width: 820px`) e sidebar recolhível (`mini-width: 68px`) com tooltips.
- **Roteamento (`src/router/`):** guardas `Router.beforeEach` validando autenticação (`meta.requiresAuth`) e perfil (`meta.roles: [2]` para Controladores e Configurações).
- **HTTP (`src/boot/axios.ts`):** interceptor de request anexa `Authorization: Bearer <token>`; interceptor de response trata `401` limpando o `LocalStorage` e redirecionando para `/`.

### 3.3. Backend (`src-backend/`)
- **Middlewares (`src-backend/middlewares/auth-middleware.ts`):** `autenticarMiddleware` (valida HMAC + `token_version` no banco), `autorizarPerfisMiddleware` e `rateLimitLoginMiddleware`.
- **Token e Criptografia (`src-backend/util/auth-token.ts`, `crypto-util.ts`):** assinatura HMAC-SHA256 com segredo local aleatório persistido em `.offport.secret` (ou `AUTH_SECRET`), `crypto.timingSafeEqual`, expiração de 24h, revogação com limpeza de TTL no `POST /logout` e criptografia AES-256-GCM para `smtp_pass`.
- **Segurança:** Express escuta apenas em `127.0.0.1` com CORS restrito a origens locais, headers de segurança, error handler global sem vazamento de stack/SQLite, allowlists explícitas contra mass-assignment (inclusive em `/configuracao/restaurar`) e operações críticas em transação (`db.transaction`).

---

## 4. Matriz de Status dos Módulos

| Módulo | Seção do Menu | Tabela SQLite | Rotas Backend | Acesso | Status |
| --- | --- | --- | --- | --- | --- |
| **Login / Logout** | Público | `login`, `usuario` | `POST /login`, `POST /logout` | Todos | **Completo** |
| **Início (Dashboard)** | Portaria | Agregado | `GET /dashboard/resumo` | Autenticados | **Completo** |
| **Visitantes** | Portaria | `visitante` | `GET`, `GET /filtro`, `POST /cadastro`, `DELETE /deletar/:id` | Autenticados | **Completo** |
| **Prestadores** | Portaria | `prestador_servico` | `GET/POST/PUT/DELETE /prestador-servico` | Autenticados | **Completo** |
| **Recebidos** | Portaria | `recebido` | `GET/POST/PUT/DELETE /recebido` | Autenticados | **Completo** |
| **Reservas** | Portaria | `reserva` | `GET/POST/PUT/DELETE /reserva` | Autenticados | **Completo** |
| **Moradores** | Portaria | `morador` | `GET/POST/PUT/DELETE /morador` | Autenticados | **Completo** |
| **Garagem** | Portaria | `garagem` | `GET/POST/PUT/DELETE /garagem` | Autenticados | **Completo** |
| **Ocorrências** | Portaria | `ocorrencia` | `GET/POST/PUT/DELETE /ocorrencia` | Autenticados | **Completo** |
| **Perfil** | Portaria | `usuario` | `GET/PUT /usuario/me`, `PUT /usuario/alterar-senha` | Autenticados | **Completo** |
| **Condomínio** | Administração | `condominio` | `GET /condominio`, `PUT /condominio/:id` (Síndico) | Leitura: todos · Edição: Síndico | **Completo** |
| **Controladores** | Administração | `usuario` | `GET/POST/PUT/DELETE /usuario`, alterar/resetar senha | Apenas Síndico | **Completo** |
| **Configurações** | Administração | `configuracao` | `GET/PUT /configuracao`, backup, restaurar, enviar e-mail | Apenas Síndico | **Completo** |
