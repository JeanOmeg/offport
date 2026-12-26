# Checklist Completo de Bugs, Correções e Melhorias — `offPort`

Checklist consolidado a partir da auditoria completa do código-fonte e atualizado conforme a execução das correções, testes unitários e testes E2E com Playwright.

> **Legenda de Prioridades:**
> - **P0 (Crítico / Bloqueador):** quebra funcionalidades principais, impede build/uso em produção ou representa vulnerabilidade grave.
> - **P1 (Alta):** bugs funcionais importantes, telas/rotas incompletas de módulos já iniciados e falhas sérias de arquitetura/banco.
> - **P2 (Média):** dívida técnica, qualidade de código, tipagem, lint, dependências e inconsistências de schema.
> - **P3 (Melhorias / Portfólio):** funcionalidades faltantes do domínio, UX/UI, testes automatizados e acabamento de portfólio.

---

## P0 — Crítico / Bloqueador

### Segurança e Autenticação
- [x] **Implementar autenticação e autorização nas rotas da API** (`Segurança`)
  - **Aplicado:** Token HMAC-SHA256 com expiração e revogação (`src-backend/util/auth-token.ts`), middleware `autenticarMiddleware` e `autorizarPerfisMiddleware([2])` (`src-backend/middlewares/auth-middleware.ts`), interceptor Bearer + tratamento `401` em `src/boot/axios.ts` e `POST /logout`.
- [x] **Remover exposição do hash de senha em `GET /usuario`** (`Segurança`)
  - **Aplicado:** `attributes: { exclude: ['senha'] }` e sanitização em `src-backend/schemas/usuario/usuario-schema.ts`.
- [x] **Restringir bind do Express para `127.0.0.1`** (`Segurança`)
  - **Aplicado:** `app_server.listen(porta, '127.0.0.1', ...)` em `src-backend/app_server.ts`.

### Bugs Funcionais Críticos
- [x] **Corrigir crash ao editar visitante no SQLite** (`Bug Funcional`)
  - **Aplicado:** Removido `{ returning: true }` em `VisitanteSchema.editarVisitante`; executa `update` seguido de `findByPk`.
- [x] **Corrigir logout que nunca limpa o `LocalStorage`** (`Bug Funcional`)
  - **Aplicado:** Corrigido `src/utils/remove-login-storage.ts` para sempre limpar as chaves de sessão e revogar o token via `POST /logout`.
- [x] **Corrigir cadastro de usuário (`POST /usuario/cadastro`) que viola `NOT NULL`** (`Bug Funcional`)
  - **Aplicado:** Mapeadas todas as colunas obrigatórias, `Op.or` em `listarPorEmailELogin`, `data_criacao` ISO string e adicionadas rotas `PUT /usuario/:id`, `DELETE /usuario/:id` e `PUT /usuario/alterar-senha`.

### Build e Empacotamento Electron
- [x] **Mover `db.sqlite` de produção para pasta gravável (`userData`)** (`Electron / Build`)
  - **Aplicado:** `configurarBancoProducao()` em `src-electron/electron-main.ts` copia `db.sqlite` para `app.getPath('userData')` e define `DB_STORAGE_PATH` lido por `src-backend/util/db.ts`.
- [x] **Corrigir `vueRouterMode` e CORS para produção no Electron** (`Electron / Build`)
  - **Aplicado:** `vueRouterMode: ctx.modeName === 'electron' ? 'hash' : 'history'` em `quasar.config.js` e `cors()` ativo em `app_server.ts`.
- [x] **Corrigir injeção de `SALT` em produção** (`Electron / Build`)
  - **Aplicado:** `SALT` exposto em `quasar.config.js` (`build.env`) e fallback seguro `10` em `usuario-schema.ts`.

---

## P1 — Alta Prioridade

### Bugs Funcionais e Fluxos Incompletos
- [x] **Corrigir lógica do filtro de visitantes (`GET /visitante/filtro`)** (`Bug Funcional`)
  - **Aplicado:** Filtragem SQL via Sequelize com `Op.like` / `AND` apenas para parâmetros preenchidos em `visitante-schema.ts` e `visitante-filtrar-service.ts`.
- [x] **Implementar de fato a tela de Controladores (antes cópia de Visitantes)** (`Bug Funcional`)
  - **Aplicado:** Refatorada em `src/pages/controladores/` conectada a `src/services/usuarios/usuario-service.ts` (`/usuario`) com KPIs, CRUD completo e modal de alteração de senha.
- [x] **Adicionar guardas de rota (`router.beforeEach`) e controle por perfil** (`Segurança / Frontend`)
  - **Aplicado:** `meta: { requiresAuth: true, roles: [2] }` em `src/router/routes.ts` e verificação no `Router.beforeEach` em `src/router/index.ts`.
- [x] **Corrigir race condition ao salvar e deletar visitantes** (`Bug Funcional`)
  - **Aplicado:** Execução sequencial (`await salvar/deletar` → `await listar`) em `src/pages/visitantes/visitantes.ts`.
- [x] **Corrigir mutação por referência ao editar visitante e valor `null` no `q-editor`** (`Bug Funcional`)
  - **Aplicado:** Clone com `{ ...row }` e substituição de `q-editor` por `textarea autogrow`.
- [x] **Corrigir conflito entre `type='datetime-local'` e `mask` no `q-input`** (`Bug Funcional`)
  - **Aplicado:** Removido `mask` / `unmasked-value` dos campos `datetime-local` com formatação `YYYY-MM-DDTHH:mm`.
- [x] **Adicionar validação nos formulários e no backend (anti mass-assignment)** (`Segurança / Bug`)
  - **Aplicado:** `:rules` nos formulários, allowlist explícita nos schemas/rotas e `try/catch` em todos os controllers.

### Electron e Inicialização
- [x] **Aguardar Express subir antes de abrir a janela Electron e corrigir bloqueio da tecla `Alt`** (`Electron / Build`)
  - **Aplicado:** `iniciarServidor(): Promise<http.Server>` aguardado no `electron-main.ts`, `mainWindow.show()` em `ready-to-show` e removido bloqueio de `input.alt`.
- [x] **Corrigir script `yarn build` e configuração `electron.packager`** (`Electron / Build`)
  - **Aplicado:** Removidos `yarn cache clean` e `db:seed:all` do `yarn build` em `package.json`; limpo o bloco `electron.packager` em `quasar.config.js`.

---

## P2 — Média Prioridade

### Banco de Dados e Consistência de Schema
- [x] **Corrigir tipos `INTEGER` indevidos em `condominio.cidade` e `condominio.estado`** (`Banco de Dados`)
  - **Aplicado:** Atualizado para `DataTypes.TEXT` em `src-backend/models/condominio/condominio-model.ts`.
- [x] **Alinhar divergências entre Migrations, Models e Interfaces TS** (`Banco de Dados / TS`)
  - **Aplicado:** Alinhados `usuario.funcao`, `IVisitante` e `PrestadorServicoModel.data_criacao` (`() => new Date().toISOString()`).
- [x] **Adicionar `down()` nos 4 seeders** (`Banco de Dados`)
  - **Aplicado:** `down()` implementado em todos os arquivos de `database/seeder/`.
- [x] **Adicionar `db.sqlite` ao `.gitignore`** (`Ambiente / Git`)
  - **Aplicado:** `db.sqlite`, `test-results/` e `playwright-report/` adicionados ao `.gitignore`.

### Qualidade de Código, TypeScript e Arquitetura
- [x] **Padronizar variáveis de ambiente entre `.env`, `quasar.config.js` e `app_server.ts`** (`Arquitetura`)
  - **Aplicado:** `PORTA_EXPRESS` e `URL` aceitos em todas as camadas.
- [x] **Limpar código morto, erros de grafia e sujeira em templates** (`Qualidade de Código`)
  - **Aplicado:** Removidos `hash-senha-padrao.ts`, `tipo-usario-schema.ts`, `usuario-logado-interface.ts`, `comp-tabela.{vue,ts}`, `tabela-util.ts` e textos soltos após `</style>`.
- [x] **Ajustar redirecionamento da página 404** (`UX / Bug`)
  - **Aplicado:** Redireciona para `/visitantes` se autenticado ou `/` caso contrário em `src/pages/error-not-found.vue`.
- [x] **Trocar `export module` legado por ES modules nos controllers** (`Qualidade de Código`)
  - **Aplicado:** `LoginController`, `UsuarioController` e `VisitanteController` migrados para objetos ES modules.
- [ ] **Atualizar/limpar `@types/sequelize` v4 e dependências major-behind (`electron 27`, `quasar`)** *(opcional para próxima janela de upgrade)*
  - Mantido compatível com o lockfile atual para não quebrar o rebuild nativo de `bcrypt`/`sqlite3` no Electron 27.

---

## P3 — Melhorias, Evolução de Domínio e Portfólio

- [x] **Completar CRUDs de todos os módulos originais do projeto** (`Domínio`)
  - **Aplicado:** Backend + Frontend + Migrations completos para **Dashboard**, **Moradores**, **Prestadores de Serviço**, **Condomínio** (leitura para Controlador, edição para Síndico), **Recebidos**, **Reservas**, **Garagem**, **Ocorrências**, **Perfil** e **Configurações** (exportar backup JSON, restaurar backup transacional e enviar backup por e-mail via SMTP).
- [x] **Poderes administrativos de senha para o Síndico** (`Segurança / Domínio`)
  - **Aplicado:** Alteração da própria senha (`PUT /usuario/alterar-senha`), definição de nova senha para outros controladores (`PUT /usuario/:id/alterar-senha`) e reset para senha padrão (`PUT /usuario/:id/resetar-senha`), além de exclusão limpa de usuários com histórico em `login`.
- [x] **Adicionar suíte de testes automatizados (Unitários + E2E com Playwright)** (`Qualidade / Portfólio`)
  - **Aplicado:** `yarn test:unit` (`2/2 passed`) e `yarn test:e2e` (`7/7 passed` em `tests/e2e/offport.spec.ts` cobrindo todos os 12 módulos, permissões, backup/restauração, dark mode, mini sidebar e logout).
