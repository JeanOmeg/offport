# Documentação da API — `offPort`

A API é executada pelo Express em `src-backend/app_server.ts` (vinculada exclusivamente a `127.0.0.1:8080`) e montada em `src-backend/route/index.routes.ts`.

- **Base URL:** `http://127.0.0.1:8080` (ou `http://localhost:8080`).
- **Formato:** `application/json` (limite padrão `1mb`, e `20mb` exclusivo para `POST /configuracao/restaurar`).
- **Segurança:** CORS restrito a origens locais, `x-powered-by` desabilitado, headers `X-Content-Type-Options: nosniff` e `X-Frame-Options: DENY`, rate limiting em `POST /login` (`429`).
- **Autenticação:** todas as rotas de negócio (incluindo `POST /logout`) exigem header `Authorization: Bearer <token>` (token HMAC-SHA256 com `token_version` validado em banco, validade de 24h e revogação com TTL).
- **Autorização:** rotas administrativas exigem perfil `Síndico` (`id_tipo_usuario = 2`), retornando `403` para Controladores.
- **Status HTTP:** `201 Created` em criações `POST`, `400` em validação, `401` em sessão ausente/expirada, `403` em permissão insuficiente, `404` em recurso inexistente, `409` em conflito/duplicidade, `429` em excesso de tentativas de login.
- **Paginação opcional:** rotas de listagem aceitam `?pagina=1&limite=50` (máx. `200`).

---

## 1. Autenticação e Saúde

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/` | Público | Healthcheck (`{ status: 'ok', app: 'offPort' }`) |
| `POST` | `/login` | Público | Valida credenciais (`bcrypt`), registra evento em `login` e retorna `{ ..., nome, token }` |
| `POST` | `/logout` | Autenticado | Revoga o token Bearer atual |

---

## 2. Dashboard

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/dashboard/resumo` | Autenticado | Retorna totais (visitantes, presentes, moradores, prestadores, ativos, usuários) e os 5 últimos visitantes/prestadores |

---

## 3. Usuários, Perfil e Controladores (`/usuario`)

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/usuario/me` | Autenticado | Retorna dados do usuário logado (sem `senha`) |
| `PUT` | `/usuario/me` | Autenticado | Atualiza dados pessoais do usuário logado |
| `PUT` | `/usuario/alterar-senha` | Autenticado | Altera a própria senha validando `{ senha_atual, nova_senha }`, invalida tokens antigos via `token_version` e retorna `{ ok: true, token }` renovado |
| `GET` | `/usuario` | Síndico | Lista todos os usuários (sem `senha` e `token_version`) |
| `POST` | `/usuario/cadastro` | Síndico | Cadastra novo controlador/síndico (`201`, valida duplicidade por `email`, `login` ou `telefone` -> `409`) |
| `PUT` | `/usuario/:id` | Síndico | Edita usuário existente (`404` se inexistente) |
| `PUT` | `/usuario/:id/alterar-senha` | Síndico | Define nova senha diretamente para outro usuário (`{ nova_senha }`, mínimo 6 caracteres) e invalida sessões anteriores |
| `PUT` | `/usuario/:id/resetar-senha` | Síndico | Gera nova senha temporária aleatória para o usuário (`{ ok: true, senha_padrao }`) e invalida sessões anteriores |
| `DELETE` | `/usuario/:id` | Síndico | Remove registros em `login` e exclui o usuário em transação (bloqueia autoexclusão -> `400`) |

---

## 4. Módulos de Portaria (Todos Autenticados)

### Visitantes (`/visitante`)
- `GET /visitante` — Lista todos os visitantes.
- `GET /visitante/filtro` — Filtra no SQL (`AND` + `Op.like` / datas) aceitando query params diretos ou `filtro` JSON.
- `POST /visitante/cadastro` — Cria novo visitante ou edita existente (quando `id` está presente).
- `DELETE /visitante/deletar/:id` — Remove visitante pelo `id`.

### Prestadores de Serviço (`/prestador-servico`)
- `GET /prestador-servico` — Lista prestadores.
- `POST /prestador-servico` — Cadastra prestador (`nome`, `documento`, `contato`, `servico`, etc.).
- `PUT /prestador-servico/:id` — Edita prestador ou registra `data_saida`.
- `DELETE /prestador-servico/:id` — Remove prestador.

### Recebidos / Encomendas (`/recebido`)
- `GET /recebido` — Lista encomendas recebidas.
- `POST /recebido` — Registra nova encomenda (`destinatario`, `apartamento`, `descricao`, etc.).
- `PUT /recebido/:id` — Atualiza encomenda ou registra retirada (`status: 'Retirado'`, `retirado_por`, `data_retirada`).
- `DELETE /recebido/:id` — Remove registro.

### Reservas de Áreas Comuns (`/reserva`)
- `GET /reserva` — Lista reservas ordenadas por data.
- `POST /reserva` — Cria reserva (valida conflito de reserva ativa na mesma `area` e `data_reserva`).
- `PUT /reserva/:id` — Atualiza reserva.
- `DELETE /reserva/:id` — Remove reserva.

### Moradores (`/morador`)
- `GET /morador`, `POST /morador`, `PUT /morador/:id`, `DELETE /morador/:id`.

### Garagem (`/garagem`)
- `GET /garagem`, `POST /garagem`, `PUT /garagem/:id`, `DELETE /garagem/:id`.

### Ocorrências (`/ocorrencia`)
- `GET /ocorrencia`, `POST /ocorrencia`, `PUT /ocorrencia/:id` (incluindo resolução), `DELETE /ocorrencia/:id`.

---

## 5. Condomínio e Configurações

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/condominio` | Autenticado | Retorna os dados do condomínio (leitura liberada para Controladores) |
| `PUT` | `/condominio/:id` | Síndico | Atualiza dados do condomínio |
| `GET` | `/configuracao` | Autenticado | Retorna parâmetros operacionais; metadados SMTP (`smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass_configurada`) são retornados apenas para Síndico (nunca expõe `smtp_pass`) |
| `PUT` | `/configuracao` | Síndico | Salva parâmetros da portaria e credenciais SMTP (criptografando `smtp_pass` com AES-256-GCM no SQLite) |
| `GET` | `/configuracao/backup` | Síndico | Exporta backup completo em JSON |
| `POST` | `/configuracao/restaurar` | Síndico | Restaura backup JSON de forma transacional (preservando usuários/logins) |
| `POST` | `/configuracao/backup/enviar-email` | Síndico | Envia backup JSON em anexo para o e-mail do síndico via SMTP (`503` se offline) |
