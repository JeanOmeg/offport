# Checklist Completa de Auditoria, Problemas e Melhorias — `offPort` (v2)

Auditoria técnica integral realizada em todas as camadas do repositório **offPort** e atualizada após a aplicação das correções, suíte real de testes unitários/integração e suíte E2E isolada com Playwright.

> **Estado final dos checks automatizados:**
> - `yarn lint` — **Passou (`0` erros)**
> - `yarn typecheck` — **Passou (`0` erros)**
> - `yarn test:unit` — **Passou (`11/11`)** — testes unitários reais (`auth-token.ts`, `crypto-util.ts`, `validacao-util.ts`) + testes de integração HTTP da API Express em SQLite isolado
> - `yarn test:e2e:isolated` — **Passou (`7/7`)** — suíte Playwright completa executada contra banco SQLite temporário isolado em `os.tmpdir()`

---

## P0 — Crítico

### Segurança e Autenticação
- [x] **Substituir segredo HMAC-SHA256 hardcoded por chave aleatória segura** (`Segurança`)
  - **Aplicado:** `src-backend/util/crypto-util.ts` gera e persiste segredo aleatório de 32 bytes em `.offport.secret` (`0o600`) quando `AUTH_SECRET` não estiver configurado; `auth-token.ts` não possui mais chave pública hardcoded.
- [x] **Restringir CORS aberto (`cors()`) no Express** (`Segurança`)
  - **Aplicado:** `src-backend/app_server.ts` restringe origens a `localhost`/`127.0.0.1`/`file://`/`app://.` e retorna `403` para origens externas (validado em teste de integração).
- [x] **Corrigir Mass Assignment e risco de deadlock SQLite em `POST /configuracao/restaurar`** (`Segurança / Banco de Dados`)
  - **Aplicado:** Allowlist explícita por tabela (`CAMPOS_BACKUP`), limite máximo por tabela e propagação de `{ transaction }` para `obterOuCriarConfiguracao(transaction)` em `src-backend/route/configuracao/configuracao.route.ts`.

### Electron e Segurança do Renderer
- [x] **Corrigir dupla inicialização do Express e erro silenciado no boot do Electron** (`Electron / Confiabilidade`)
  - **Aplicado:** `iniciarServidor()` idempotente com `promessa_servidor` memoizada + `OFFPORT_MANUAL_START` + `dialog.showErrorBox` e `app.quit()` em falha no `src-electron/electron-main.ts`.
- [x] **Adicionar Content-Security-Policy (CSP) e explicitar `sandbox: true` no `BrowserWindow`** (`Electron / Segurança`)
  - **Aplicado:** `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, `webSecurity: true` e `configurarCsp()` via `session.defaultSession.webRequest.onHeadersReceived`.

### Banco de Dados
- [x] **Corrigir tipos `INTEGER` indevidos em `condominio` e `defaultValue: new Date()` congelado em migrations** (`Banco de Dados`)
  - **Aplicado:** Corrigidos `cidade`/`estado` para `TEXT` e `defaultValue` dinâmico via `Sequelize.literal` em `20231104031334-criar-tabela-condominio.js`, além da nova migration `20261226000001-auditoria-v2-indices-e-token-version.js`.

### Testes
- [x] **Corrigir teste unitário `auth-token.test.js` que não importa nem testa o código real** (`Testes`)
  - **Aplicado:** Adicionado `tsconfig.test.json`; `tests/unit/auth-token.test.js` importa e testa o código real compilado de `auth-token.ts`, `crypto-util.ts` e `validacao-util.ts`.

---

## P1 — Alto

### Segurança e Autenticação (Backend)
- [x] **Ativar `PRAGMA foreign_keys = ON`, `WAL` e `busy_timeout` no SQLite** (`Banco de Dados / Integridade`)
  - **Aplicado:** `inicializarBanco()` em `src-backend/util/db.ts`.
- [x] **Criptografar `smtp_pass` antes de persistir no SQLite** (`Segurança`)
  - **Aplicado:** AES-256-GCM (`enc:v1:...`) via `criptografarTexto`/`descriptografarTexto` em `configuracao.route.ts` (validado no teste de integração).
- [x] **Implementar Rate Limiting em `POST /login` e fortalecer política de senhas** (`Segurança`)
  - **Aplicado:** `rateLimitLoginMiddleware` (`429` + `Retry-After`), senha mínima elevada para 6 caracteres e senha temporária aleatória gerada em `resetarSenhaPadrao`.
- [x] **Corrigir revogação de tokens (memory leak, `/logout` aberto e invalidação ao alterar senha/perfil/excluir usuário)** (`Segurança / Memória`)
  - **Aplicado:** `POST /logout` protegido por `autenticarMiddleware`, limpeza de TTL em `tokens_revogados` (`Map`), e `token_version` na tabela `usuario` validado em `autenticarMiddleware` (com renovação do token ativo em `PUT /usuario/alterar-senha`).
- [x] **Validar e-mails e proteger contra SMTP Header Injection / portas inválidas em `/configuracao/backup/enviar-email`** (`Segurança`)
  - **Aplicado:** `validarEmail`, `sanitizarHeaderEmail` e validação de porta `1..65535`.
- [x] **Parar de expor mensagens internas do Sequelize/SQLite/Nodemailer nas respostas HTTP** (`Segurança / API`)
  - **Aplicado:** `tratarErroHttp()` e `AppError` em `src-backend/util/app-error.ts` adotados em todas as rotas/controllers.
- [ ] **Revisar permissões de `DELETE` para Controladores e avaliar trilha de auditoria / soft-delete** *(decisão de produto futura — mantido compatível com o fluxo operacional atual da portaria)*

### Electron e Ciclo de Vida
- [x] **Executar migrations pendentes automaticamente no banco de produção (`userData/db.sqlite`)** (`Electron / Banco de Dados`)
  - **Aplicado:** `executarMigracoesRuntime()` em `src-backend/util/db.ts` com backup `.bak` automático antes de alterar schema.
- [x] **Implementar Single Instance Lock, Graceful Shutdown e bloqueio de navegação externa no Electron** (`Electron / Confiabilidade`)
  - **Aplicado:** `app.requestSingleInstanceLock()`, `fecharServidor()` em `before-quit`, `setWindowOpenHandler` e bloqueio de `will-navigate` em `src-electron/electron-main.ts`.

### Backend, Regras de Negócio e Banco de Dados
- [x] **Corrigir falta de validação nos endpoints `PUT /:id`, `DELETE /:id` e conversões inseguras para `Number`** (`API / Integridade`)
  - **Aplicado:** `src-backend/util/validacao-util.ts` aplicado consistentemente em `POST`, `PUT` e `DELETE` de todas as entidades.
- [x] **Corrigir verificação de conflito de reservas no `PUT /reserva/:id`, race condition e validação de horários** (`API / Regra de Negócio`)
  - **Aplicado:** Validação de conflito por área/data/faixa horária em transação (`db.transaction`) no `POST` e no `PUT`, retornando `409 Conflict`, além de validação `HH:mm` e `horario_fim > horario_inicio`.
- [x] **Envolver `deletarColaborador` em transação** (`Banco de Dados`)
  - **Aplicado:** `db.transaction` em `src-backend/schemas/usuario/usuario-schema.ts`.
- [x] **Tratar duplicidade de `usuario.telefone` e `morador.email` com `409 Conflict`** (`API / Banco de Dados`)
  - **Aplicado:** Verificação prévia + mapeamento de `SequelizeUniqueConstraintError` para `409`.
- [x] **Criar índices nas colunas de busca, ordenação e chaves estrangeiras** (`Banco de Dados / Performance`)
  - **Aplicado:** 10 índices secundários na migration `20261226000001-auditoria-v2-indices-e-token-version.js` e em `executarMigracoesRuntime()`.
- [x] **Padronizar códigos de status HTTP na API REST** (`API`)
  - **Aplicado:** `201` em criação, `400` validação, `401` auth, `403` RBAC, `404` não encontrado, `409` conflito, `429` rate limit, `500` erro interno.
- [x] **Corrigir fragilidades dos seeders (`hashSenhaPadraoJs` sem fallback e `down()` destrutivo)** (`Banco de Dados / Seeders`)
  - **Aplicado:** Fallbacks seguros em `database/util/hash-senha-padrao-js.js` e seeder de visitantes corrigido.

### Frontend — Bugs Funcionais e Confiabilidade
- [x] **Adicionar `try/catch` e feedback de erro em exclusões e ações assíncronas de tabela** (`Bugs / Frontend`)
  - **Aplicado:** `recebidos-page.vue`, `reservas-page.vue`, `garagem-page.vue`, `ocorrencias-page.vue`, `prestadores-page.vue`, `moradores-page.vue` e `visitantes.ts`.
- [x] **Parar de destruir `AxiosError` nos services legados (`login` e `visitantes`)** (`Bugs / Arquitetura`)
  - **Aplicado:** `login-service.ts` e `visitante-*-service.ts` propagam `AxiosError`; tela de login diferencia backend offline de credenciais inválidas.
- [x] **Corrigir cálculo de `data_reserva` em UTC (`toISOString`)** (`Bugs`)
  - **Aplicado:** `dataLocalHojeISO()` em `src/utils/date-utils.ts` usado em `reservas-page.vue` e `configuracoes-page.vue`.
- [x] **Corrigir validações quebradas ou ausentes em formulários críticos** (`Bugs / Validação`)
  - **Aplicado:** Precedência de senha e campos `NOT NULL` em `controladores.vue`, datas/horários em `prestadores`/`reservas`/`visitantes`, campos `NOT NULL` + `condominio.id` em `condominio-page.vue`, validações + alerta de SMTP não salvo em `configuracoes-page.vue`.
- [x] **Corrigir busca de Prestadores que ignora `apartamento`** (`Bugs`)
  - **Aplicado:** `prestadores-page.vue` filtra por `apartamento` (validado em E2E).
- [x] **Preservar filtros avançados de Visitantes após salvar, excluir ou registrar saída** (`Bugs / UX`)
  - **Aplicado:** `recarregarVisitantes()` em `src/pages/visitantes/visitantes.ts`.
- [x] **Evitar remount completo de `layout-padrao.vue` a cada navegação** (`Performance / Arquitetura / UX`)
  - **Aplicado:** Rota pai única em `src/router/routes.ts` (validado em E2E com persistência de `q-drawer--mini` entre rotas).
- [x] **Adicionar `timeout` no Axios e evitar race condition em múltiplos `401` simultâneos** (`Bugs / Segurança Frontend`)
  - **Aplicado:** `timeout: 15000`, lock `redirecionando_401`, exceção para `logout` e notificação de sessão expirada em `src/boot/axios.ts`.
- [x] **Remover empresa hardcoded `'Condomínio Terra Nova'` ao criar controlador** (`Bugs`)
  - **Aplicado:** Nome do condomínio carregado dinamicamente via `carregarCondominioService()` em `controladores.ts`.

### Testes e Documentação Crítica
- [x] **Isolar banco SQLite na suíte E2E para não corromper `db.sqlite` de desenvolvimento** (`Testes`)
  - **Aplicado:** `scripts/run-e2e-isolado.js` (`yarn test:e2e:isolated`) e `DB_STORAGE_PATH` em `tests/e2e/offport.spec.ts` + usuário controlador temporário próprio.
- [x] **Criar suíte real de testes unitários e de integração da API** (`Testes`)
  - **Aplicado:** `tests/unit/auth-token.test.js` + `tests/unit/api-integration.test.js` (`11/11 passed`).
- [x] **Atualizar DER de `condominio` em `docs/banco-de-dados.md` (13 colunas ausentes)** (`Documentação`)
  - **Aplicado:** Todas as 28 colunas de `condominio` e `usuario.token_version` atualizadas no DER.

---

## P2 — Médio

- [x] **Eliminar imports quebráveis `app/src-backend/...` no backend** (`Arquitetura`)
  - **Aplicado:** Substituídos por imports relativos em todos os services/schemas do backend.
- [x] **Otimizar `GET /dashboard/resumo` e adicionar paginação opcional nas listagens** (`Performance / API`)
  - **Aplicado:** `count()` + `limit: 5` no dashboard e `extrairPaginacao(req.query)` nas rotas de listagem.
- [x] **Adicionar error handler global, 404 JSON e headers de segurança no Express 4** (`API / Segurança`)
  - **Aplicado:** `src-backend/app_server.ts`.
- [x] **Desativar `logging: console.log` do Sequelize em produção** (`Segurança / Performance`)
  - **Aplicado:** Ativo apenas com `NODE_ENV === 'development' && DB_LOGGING === 'true'`.
- [x] **Restringir limite de body `20mb` apenas à rota de restauração de backup** (`Segurança / Performance`)
  - **Aplicado:** `1mb` global e `20mb` apenas em `/configuracao/restaurar`.
- [x] **Ocultar metadados SMTP em `GET /configuracao` para Controladores e alinhar docs** (`Segurança / Documentação`)
  - **Aplicado:** `configuracao.route.ts` + `docs/api.md` (validado em integração e E2E).
- [x] **Validar e normalizar datas ISO-8601 no backend** (`Banco de Dados / API`)
  - **Aplicado:** `normalizarDataIso()` em `src-backend/util/validacao-util.ts`.
- [x] **Corrigir mutação em `computed` e `LocalStorage` não-reativo em `comp-toolbar.ts`** (`Arquitetura / Bugs`)
  - **Aplicado:** `src/utils/use-sessao.ts` sincronizado em login, logout e edição de perfil (validado em E2E).
- [x] **Separar `limparSessaoLocal()` de `logout()` e redirecionar usuário autenticado fora de `/`** (`Arquitetura / UX`)
  - **Aplicado:** `remove-login-storage.ts` e `src/router/index.ts`.
- [x] **Ajustar redirecionamento de acesso negado para `/dashboard` com feedback** (`UX / Segurança Frontend`)
  - **Aplicado:** `src/router/index.ts`.
- [x] **Aplicar whitelist em `setLoginStorage` e payload explícito em `perfil-page.vue`** (`Segurança Frontend`)
  - **Aplicado:** `set-login-storage.ts` e `perfil-page.vue`.
- [x] **Corrigir busca e colunas ausentes em Ocorrências e Recebidos** (`Bugs / UX`)
  - **Aplicado:** Busca por unidade + colunas de unidade/datas em `ocorrencias-page.vue` e `recebidos-page.vue`.
- [x] **Centralizar validadores de formulário (`src/utils/validadores.ts`)** (`UX / Validação`)
  - **Aplicado:** E-mail regex, placa Mercosul/antiga, inteiros positivos, máscara dinâmica de telefone e limpeza de `vaga` em `moradores-page.vue`.
- [x] **Corrigir ordenação/formatação de datas, filtros rápidos por status e empty states contextuais** (`UX / Bugs`)
  - **Aplicado:** `compararDatas`, `formatarDataBr`, `q-btn-toggle` de status e `#no-data` contextual em todas as telas.
- [x] **Corrigir acessibilidade por teclado (botões de senha e KPI cards)** (`Acessibilidade`)
  - **Aplicado:** `<q-btn>` em todos os toggles de senha e `role='button' tabindex='0' @keydown` nos KPI cards do Dashboard.
- [x] **Corrigir contrastes no Dark Mode e posicionamento do `thead` sticky** (`UX / Dark Mode`)
  - **Aplicado:** `src/css/app.scss` e botões secundários adaptados ao tema escuro.
- [x] **Melhorar UX de carregamento, modais, atalhos e responsividade inicial do drawer** (`UX / Responsividade`)
  - **Aplicado:** `drawer_aberto = ref($q.screen.gt.sm)`, `q-inner-loading`, `:disable='salvando'`, `Promise.all` em Reservas e proteção de `Ctrl+N` em inputs.
- [x] **Expor campos administrativos faltantes em `condominio-page.vue` (incluindo `email_sindico`)** (`UX / Domínio`)
  - **Aplicado:** Seção "Contatos Administrativos e Garagem" em `condominio-page.vue`.
- [x] **Remover duplicação de "Alterar minha senha" entre `controladores.vue` e `perfil-page.vue`** (`Arquitetura`)
  - **Aplicado:** Botão em `controladores.vue` redireciona para `/perfil`.
- [x] **Expandir cobertura E2E e atualizar `docs/api.md` / `docs/arquitetura.md`** (`Testes / Documentação`)
  - **Aplicado:** 7 fluxos E2E abrangendo RBAC, 403, URL direta, 404, conflito de reserva, busca por apto, perfil reativo, reset com senha temporária e backup/restaurar.
- [ ] **Remover `@types/sequelize` v4 legado e eliminar `any` remanescentes / gerar `db.prod.sqlite` limpo no `yarn build`** *(recomendado para a próxima janela de upgrade de dependências/empacotamento)*

---

## P3 — Baixo

- [x] **Extrair utilitários duplicados (`date-utils.ts`, dark mode em `App.vue`, `limparSessaoLocal`)** (`Arquitetura`)
- [x] **Remover código morto (`electron-preload.ts`, `path` em `quasar.config.js`, `{ raw: true }` inócuo em `login-schema.ts`)** (`Limpeza`)
- [x] **Padronizar `<script lang='ts'>`, Composition API, `v-model.number` e `asyncHandler`** (`Qualidade de Código`)
- [x] **Exportar `exibirNotificacao` (sem acento) e corrigir `.card-principal` no CSS** (`Qualidade de Código`)
- [x] **Alinhar `ETipoUsuario` removendo `administrador = 3`** (`Arquitetura`)
- [x] **Ajustar redirecionamento da página 404 para `/dashboard` quando autenticado** (`UX`)
- [x] **Polir Dashboard com `q-skeleton` e fallback `v.morador || '—'`** (`UX`)
- [x] **Exibir tooltip do menu lateral apenas no modo `mini` ou em itens desabilitados** (`UX`)
- [x] **Formatar telefones nas tabelas de Moradores e Controladores** (`UX`)
- [x] **Adicionar modo "Visualizar" em Garagem, Moradores e Ocorrências** (`UX`)
- [ ] **Remover dependência `sequelize-typescript` não utilizada do `package.json` / padronizar `.gitattributes` para LF** *(limpeza opcional de manutenção)*
