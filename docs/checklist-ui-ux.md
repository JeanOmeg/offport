# Checklist de UI/UX e Responsividade — `offPort`

Auditoria focada em **interface, experiência de uso, identidade visual, responsividade e acessibilidade**, levantada diretamente a partir dos templates Vue/Quasar, estilos (`src/css/`), layouts e componentes atuais.

> **Legenda de Prioridades:**
> - **P0 (Crítico de UX/Layout):** quebra layout em telas diferentes, confunde o usuário ou prejudica tarefas essenciais da portaria.
> - **P1 (Alto Impacto Visual/Usabilidade):** melhora drasticamente a aparência moderna, fluidez operacional e responsividade.
> - **P2 (Refinamento e Consistência):** padronização de componentes, microcopy, acessibilidade e estados vazios/erro.
> - **P3 (Polimento / Diferenciais de Portfólio):** tema escuro, dashboard inicial, atalhos de teclado e microinterações.

---

## P0 — Layout Quebrado, Responsividade e Usabilidade Crítica

### Responsividade
- [x] **Substituir grid fixo `col-4` por breakpoints responsivos na tela de Visitantes** *(pendente replicar em `controladores.vue` quando o módulo for refatorado)*
  - **Onde:** `src/pages/visitantes/visitantes.vue`
  - **Aplicado:** Campos migrados para `col-12 col-sm-6 col-md-4` (e `col-12 col-sm-6` para datas) com `q-col-gutter-md`.
- [x] **Remover alturas/larguras rígidas baseadas em `$q.screen.height` e `!important`**
  - **Onde:** `src/css/app.scss`, `src/pages/visitantes/visitantes.vue`
  - **Aplicado:** Removidas classes `.tabela-1200/1080/720`, `.dialog-height-1200/1080/720`, `.dialog-width: 70%`, `.editor-full-hd/hd` e `width: 25%`; substituídas por `.offport-card` e `.offport-dialog-card` (`width: 92vw; max-width: 820px; max-height: 90vh`) com rolagem interna.
- [x] **Tornar o menu lateral (`q-drawer`) recolhível e responsivo**
  - **Onde:** `src/components/comp-toolbar.vue`, `src/components/comp-toolbar.ts`
  - **Aplicado:** Botão de menu no header alternando modo `mini` em desktop e overlay temporário abaixo de `1024px`.
- [x] **Corrigir responsividade da tela de Login e rodapé fixo sobreposto**
  - **Onde:** `src/pages/login/login-page.vue`, `src/css/app.scss`
  - **Aplicado:** Layout split-screen responsivo em card centralizado (painel lateral oculto abaixo de `md`) e rodapé no fluxo normal da página.

### Navegação e Fluxos que Confundem o Usuário
- [x] **Eliminar o redirecionamento enganoso dos 9 itens de menu para `/visitantes`**
  - **Onde:** `src/components/comp-toolbar.ts`, `src/components/comp-menu-toolbar.vue`
  - **Aplicado:** Módulos ainda não implementados marcados como `disable` com badge `"Em breve"`.
- [x] **Adicionar confirmação antes de deletar registros e antes de sair (logout)**
  - **Onde:** `src/pages/visitantes/visitantes.ts`, `src/components/comp-toolbar.ts`, `quasar.config.js` (plugin `Dialog`)
  - **Aplicado:** Diálogos de confirmação via `$q.dialog` antes de excluir visitantes, registrar saída ou encerrar sessão.

---

## P1 — Design Visual, Identidade e Fluidez Operacional

### Identidade Visual e Design System
- [x] **Reestruturar a paleta de cores e corrigir falhas graves de contraste**
  - **Onde:** `src/css/quasar.variables.scss`, `quasar.config.js`, `src/css/app.scss`
  - **Aplicado:** Paleta moderna de alto contraste (`primary: #1e3a5f`, `secondary: #0284c7`, `positive: #16a34a`, `negative: #dc2626`, `warning: #d97706`), fundo neutro `#f1f5f9` (claro) / `#0b1120` (escuro) e scrollbar discreta.
- [x] **Modernizar o estilo de cards, inputs, botões e separadores**
  - **Onde:** `src/pages/visitantes/visitantes.vue`, `src/pages/login/login-page.vue`, `src/css/app.scss`
  - **Aplicado:** Inputs `outlined dense`, cards `.offport-card` com bordas suaves e botões `unelevated no-caps`.
- [x] **Reformular a sidebar (`comp-menu-toolbar.vue`) e o cabeçalho (`comp-toolbar.vue`)**
  - **Onde:** `src/components/comp-menu-toolbar.vue`, `src/components/comp-toolbar.vue`
  - **Aplicado:** Ícones à esquerda, destaque visual no item ativo (`offport-menu-item--active`), agrupamento (*Portaria* / *Administração*) e exibição do usuário + perfil (`Síndico` / `Controlador`) no header.

### Fluxo Operacional de Portaria (Visitantes)
- [x] **Trocar o dialog intermediário de clique na linha por ações diretas na tabela**
  - **Onde:** `src/pages/visitantes/visitantes.vue`, `src/pages/visitantes/visitantes.ts`
  - **Aplicado:** Coluna `Ações` direta na `q-table` com botões **Registrar saída**, **Visualizar**, **Editar** e **Excluir** (todos com tooltip e `aria-label`).
- [x] **Trocar o `q-fab` de ação única por um botão primário no topo da tela**
  - **Onde:** `src/pages/visitantes/visitantes.vue`
  - **Aplicado:** Botão `+ Novo Visitante` fixo no cabeçalho da página.
- [x] **Melhorar drasticamente a UX dos filtros**
  - **Onde:** `src/pages/visitantes/visitantes.vue`, `src/pages/visitantes/visitantes.ts`
  - **Aplicado:** Busca rápida instantânea (`Ctrl + K`), filtro rápido de status (`Todos` / `No condomínio` / `Saíram`), painel expansível de filtros avançados sem apagar os campos ao pesquisar, chips removíveis de filtros ativos e botão "Limpar filtros".
- [x] **Limpar e agilizar o modal de cadastro de visitante**
  - **Onde:** `src/pages/visitantes/visitantes.vue`, `src/pages/visitantes/visitantes.ts`
  - **Aplicado:** Removido `model_fake`, substituído `q-editor` por `textarea autogrow`, pré-preenchimento automático de `controlador` e `data_entrada`, clone de objeto ao editar, botão "Cancelar" e modo visualização com botão "Editar".
- [x] **Remover atraso artificial de 600ms no loading global**
  - **Onde:** `src/utils/loading-notify-utils.ts`, `src/pages/visitantes/visitantes.ts`
  - **Aplicado:** Removido `setTimeout` de 600ms e migrado carregamento da tela de visitantes para `:loading` local na tabela e nos botões.

---

## P2 — Acessibilidade, Feedback e Consistência

### Tela de Login
- [x] **Adicionar toggle de mostrar/ocultar senha e estado de loading no botão de login**
  - **Onde:** `src/pages/login/login-page.vue`, `src/pages/login/login-page.ts`
  - **Aplicado:** Ícone `visibility`/`visibility_off` no campo de senha e `:loading='carregando'` no botão Entrar.

### Tabela e Estados Vazios
- [x] **Reativar paginação nativa da `q-table` e remover manipulação manual do DOM**
  - **Onde:** `src/pages/visitantes/visitantes.vue`, `src/pages/visitantes/visitantes.ts`
  - **Aplicado:** Paginação nativa (`10 / 25 / 50`), badges de status (`No condomínio` / `Saiu`) e slot `#no-data` ilustrado com CTA contextual.

### Acessibilidade (a11y) e Microcopy
- [x] **Adicionar `aria-label` e `<q-tooltip>` em todos os botões apenas com ícone**
  - **Onde:** `comp-toolbar.vue`, `login-page.vue`, `visitantes.vue`
- [x] **Corrigir textos visíveis e padronizar a página 404**
  - **Onde:** `visitantes.vue`, `comp-toolbar.vue`, `error-not-found.vue`
- [x] **Melhorar feedback de validação em formulários**
  - **Onde:** `visitantes.vue`, `login-page.vue`
  - **Aplicado:** Campos obrigatórios marcados com `*`, `:rules` e `lazy-rules`.

---

## P3 — Polimento e Diferenciais de Portfólio

- [x] **Cards de KPI de resumo na tela de Visitantes**
  - **Aplicado:** Faixa de KPIs no topo (*Total listado*, *No condomínio*, *Saídas registradas*).
- [x] **Criar uma página dedicada de Dashboard inicial (Home) para a portaria**
  - **Aplicado:** Criada [src/pages/dashboard/dashboard-page.vue](../src/pages/dashboard/dashboard-page.vue) com KPIs em tempo real (*Visitantes presentes*, *Prestadores ativos*, *Moradores*, *Equipe da portaria*), últimos visitantes e acessos rápidos.
- [x] **Implementar alternância Claro / Escuro (Dark Mode)**
  - **Aplicado:** Toggle no header e na tela de login com persistência em `LocalStorage` (`dark_mode`).
- [x] **Atalhos de teclado para operação rápida na portaria**
  - **Aplicado:** `Ctrl + K` (busca rápida) e `Ctrl + N` (novo visitante) na tela de Visitantes.
- [x] **Microinterações e transições suaves entre telas e modais**
  - **Aplicado:** Transição `fade` no `layout-padrao.vue`, hover nos cards KPI e notificações padronizadas em `top-right`.
- [x] **Replicar o novo padrão visual na tela de Controladores (`src/pages/controladores/`)**
  - **Aplicado:** Tela totalmente refatorada com CRUD real em `/usuario`, KPIs, modal responsivo e modal de alteração de senha.
