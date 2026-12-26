# offPort

Sistema desktop **offline-first** para controle de acesso e gestão completa de portaria de condomínios, construído com **Quasar (Vue 3 + TypeScript)**, **Electron**, **Express**, **Sequelize** e **SQLite**.

---

## Funcionalidades

### Portaria
- **Painel Inicial (Dashboard):** KPIs em tempo real (*Visitantes presentes*, *Prestadores ativos*, *Moradores*, *Equipe da portaria*), últimos visitantes e acessos rápidos.
- **Visitantes:** CRUD completo, busca rápida instantânea (`Ctrl + K`), filtro de status, filtros avançados expansíveis, atalho de novo cadastro (`Ctrl + N`) e registro rápido de saída.
- **Prestadores de Serviço:** controle de entradas, serviço executado, empresa, unidade e baixa rápida de saída.
- **Recebidos (Encomendas):** registro de entregas/correspondências recebidas na portaria e baixa de retirada com nome de quem retirou.
- **Reservas de Áreas Comuns:** agendamento de espaços (salão de festas, churrasqueira, quadra etc.) com bloqueio automático de conflito por área/data.
- **Moradores:** cadastro completo de moradores, unidades, contatos e vagas.
- **Garagem:** gestão de vagas, tipo (Morador/Visitante/PCD), status, veículo e placa.
- **Livro de Ocorrências:** registro de incidentes por categoria e prioridade, acompanhamento de status e resolução rápida.
- **Perfil:** edição dos dados pessoais e alteração da própria senha pelo usuário logado.

### Administração
- **Condomínio:** visualização para Controladores (`Somente leitura`) e edição completa para Síndicos.
- **Controladores de Acesso (Síndico):** CRUD completo de usuários/perfis, alteração da própria senha, além de **alterar** ou **resetar para a senha padrão** a senha de outros controladores.
- **Configurações (Síndico):** parâmetros operacionais da portaria, áreas comuns dinâmicas, **Exportar backup (JSON)**, **Importar/Restaurar backup (transacional)** e **Enviar backup por e-mail (SMTP)** quando conectado à internet.

### Experiência e Segurança
- Interface moderna e responsiva com **Modo Claro e Modo Escuro (Dark Mode)** persistido localmente e menu lateral recolhível (`mini`).
- Autenticação com token **HMAC-SHA256** (`Authorization: Bearer`), revogação no logout, controle de acesso por perfil (`Síndico` vs `Controlador`) e bind local exclusivo em `127.0.0.1`.
- Cobertura de testes unitários e **suíte E2E com Playwright**.

---

## Stack Tecnológica

- **Frontend:** Vue 3, Quasar Framework v2, Vue Router, TypeScript, Axios
- **Desktop:** Electron 27 (`@quasar/app-webpack`)
- **Backend Embarcado:** Node.js, Express 4, CORS, bcrypt, Nodemailer (SMTP), dotenv
- **Banco de Dados:** SQLite 3 + Sequelize 6 (`sequelize-cli` com migrations e seeders)
- **Testes:** `node:test` + `@playwright/test`

---

## Como Rodar Localmente

### Pré-requisitos
- Node.js 18 ou 20
- Yarn (`yarn.lock`)

### 1. Instalar dependências e configurar `.env`
```bash
yarn
cp .env.exemplo .env
```

### 2. Inicializar o banco SQLite
```bash
yarn db:init
```
Executa todas as 9 migrations e popula os dados iniciais (perfis, condomínio exemplo, usuários padrão e visitantes de exemplo).

### 3. Iniciar em desenvolvimento
```bash
yarn dev
```
Sobe o frontend Quasar (`http://localhost:9000`), a API Express (`http://127.0.0.1:8080`) e abre a janela do Electron.

---

## Credenciais Padrão de Desenvolvimento

| Perfil | Nome | Login | Senha Padrão |
| --- | --- | --- | --- |
| Síndico (Admin) | Jean Fernandes | `sindico` | `123456` |
| Controlador | José da Silva | `joseporteiro` | `123456` |

---

## Scripts Principais

| Comando | Descrição |
| --- | --- |
| `yarn dev` | Inicia Quasar + Express + Electron em desenvolvimento |
| `yarn build` | Executa migrations e gera o build Electron |
| `yarn db:init` | Roda migrations e seeders no SQLite |
| `yarn db:migrate` | Executa migrations pendentes |
| `yarn lint` | Valida padrão de código com ESLint |
| `yarn typecheck` | Valida tipos TypeScript (`tsc --noEmit --skipLibCheck`) |
| `yarn test:unit` | Executa testes unitários (`node --test`) |
| `yarn test:e2e` | Executa suíte E2E completa no Playwright (com `yarn dev` ativo) |

---

## Documentação Técnica

- [AGENTS.md](./AGENTS.md) — Guia de contexto, comandos e convenções para agentes e desenvolvedores.
- [docs/arquitetura.md](./docs/arquitetura.md) — Arquitetura, diagramas Mermaid e matriz dos módulos.
- [docs/banco-de-dados.md](./docs/banco-de-dados.md) — DER em Mermaid (12 tabelas), migrations e seeders.
- [docs/api.md](./docs/api.md) — Catálogo completo das rotas Express, autenticação e permissões.
- [docs/checklist.md](./docs/checklist.md) — Checklist técnico priorizado (`P0`–`P3`) e status de execução.
- [docs/checklist-ui-ux.md](./docs/checklist-ui-ux.md) — Checklist de UI/UX, responsividade e acessibilidade.

---

## Licença

Distribuído sob a licença **LGPL-3.0-only**. Veja [LICENSE](./LICENSE).
