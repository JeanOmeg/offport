# Banco de Dados — `offPort`

O projeto utiliza **SQLite 3** (`./db.sqlite` em dev e `userData/db.sqlite` em produção empacotada) gerenciado via **Sequelize 6** e **Sequelize CLI**.

---

## 1. Diagrama Entidade-Relacionamento (DER — 12 Tabelas)

```mermaid
erDiagram
  tipo_usuario {
    INTEGER id PK
    TEXT role UK
    TEXT data_criacao
    TEXT data_edicao
  }

  usuario {
    INTEGER id PK
    INTEGER id_tipo_usuario FK
    TEXT nome
    TEXT login UK
    TEXT senha
    TEXT email UK
    TEXT telefone UK
    TEXT endereco
    TEXT bairro
    TEXT cidade
    TEXT funcao
    TEXT turno
    TEXT empresa
    TEXT observacao
    INTEGER token_version
    TEXT data_criacao
    TEXT data_edicao
  }

  login {
    INTEGER id PK
    INTEGER id_tipo_usuario FK
    INTEGER id_usuario FK
    TEXT login
    TEXT data_criacao
  }

  condominio {
    INTEGER id PK
    TEXT nome
    TEXT endereco
    TEXT bairro
    TEXT cidade
    TEXT estado
    TEXT tipo
    INTEGER qtd_apartamento
    INTEGER qtd_bloco
    TEXT garagem
    INTEGER qtd_vaga
    TEXT sindico
    TEXT telefone_sindico
    TEXT email_sindico
    TEXT telefone_condominio
    TEXT email_condominio
    TEXT administradora
    TEXT telefone_administradora
    TEXT email_administradora
    TEXT seguranca
    TEXT telefone_seguranca
    TEXT email_seguranca
    TEXT servicos_gerais
    TEXT telefone_servicos_gerais
    TEXT email_servicos_gerais
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  morador {
    INTEGER id PK
    TEXT nome
    INTEGER apartamento
    TEXT bloco
    TEXT telefone
    TEXT email UK
    TEXT garagem
    TEXT vaga
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  visitante {
    INTEGER id PK
    TEXT nome
    TEXT documento
    TEXT morador
    TEXT controlador
    TEXT contato
    INTEGER apartamento
    TEXT bloco
    TEXT garagem
    TEXT vaga
    TEXT data_entrada
    TEXT data_saida
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  prestador_servico {
    INTEGER id PK
    TEXT nome
    TEXT documento
    TEXT contato
    INTEGER apartamento
    TEXT bloco
    TEXT garagem
    TEXT vaga
    TEXT servico
    TEXT empresa
    TEXT data_entrada
    TEXT data_saida
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  recebido {
    INTEGER id PK
    TEXT destinatario
    INTEGER apartamento
    TEXT bloco
    TEXT descricao
    TEXT codigo_rastreio
    TEXT entregador
    TEXT recebido_por
    TEXT status
    TEXT retirado_por
    TEXT data_recebimento
    TEXT data_retirada
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  reserva {
    INTEGER id PK
    TEXT area
    TEXT morador
    INTEGER apartamento
    TEXT bloco
    TEXT data_reserva
    TEXT horario_inicio
    TEXT horario_fim
    TEXT status
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  garagem {
    INTEGER id PK
    TEXT vaga
    TEXT bloco
    INTEGER apartamento
    TEXT morador
    TEXT veiculo
    TEXT placa
    TEXT tipo
    TEXT status
    TEXT observacao
    TEXT data_criacao
    TEXT data_edicao
  }

  ocorrencia {
    INTEGER id PK
    TEXT titulo
    TEXT categoria
    TEXT prioridade
    TEXT status
    INTEGER apartamento
    TEXT bloco
    TEXT registrado_por
    TEXT descricao
    TEXT resolucao
    TEXT data_ocorrencia
    TEXT data_criacao
    TEXT data_edicao
  }

  configuracao {
    INTEGER id PK
    TEXT nome_portaria
    BOOLEAN exigir_documento_visitante
    INTEGER tempo_alerta_horas
    TEXT areas_comuns
    TEXT tema_padrao
    TEXT email_backup_destino
    TEXT smtp_host
    INTEGER smtp_port
    BOOLEAN smtp_secure
    TEXT smtp_user
    TEXT smtp_pass
    TEXT data_criacao
    TEXT data_edicao
  }

  tipo_usuario ||--o{ usuario : "possui"
  tipo_usuario ||--o{ login : "classifica"
  usuario ||--o{ login : "registra"
```

---

## 2. Migrations (`database/migration/`)

1. `20231104025749-criar-tabela-tipo-usuario.js` — Cria `tipo_usuario`.
2. `20231104031334-criar-tabela-condominio.js` — Cria `condominio`.
3. `20231104031700-criar-tabela-usuario.js` — Cria `usuario` (FK `id_tipo_usuario`).
4. `20231104164828-criar-tabela-morador.js` — Cria `morador`.
5. `20231104164928-criar-tabela-visitante.js` — Cria `visitante`.
6. `20231104165145-criar-tabela-prestador-servico.js` — Cria `prestador_servico`.
7. `20231104165457-criar-tabela-login.js` — Cria `login` (FKs `id_tipo_usuario`, `id_usuario`).
8. `20261226111500-criar-tabelas-modulos-portaria.js` — Cria `recebido`, `reserva`, `garagem`, `ocorrencia` e `configuracao`.
9. `20261226112600-adicionar-smtp-configuracao.js` — Adiciona colunas de e-mail/SMTP em `configuracao`.

---

## 3. Seeders (`database/seeder/`)

Todos os 4 seeders implementam `up()` e `down()`:
1. `20231104170045-atualizar-tabela-tipo-usuario-adicionar-roles.js` — `Controlador` (`1`) e `Sindico` (`2`).
2. `20231104170050-atualizar-tabela-condominio-adicionar-condominio.js` — `Condomínio Terra Nova`.
3. `20231104170055-atualizar-tabela-usuario-adicionar-usuarios.js` — `sindico` e `joseporteiro` com hash bcrypt da `SENHA_PADRAO`.
4. `20231104170060-atualizar-tabela-visitante-adicionar-visitantes.js` — 20 visitantes fictícios para desenvolvimento.

---

## 4. Boas Práticas Aplicadas no Banco

- **Timestamps dinâmicos:** todos os models Sequelize usam `defaultValue: () => new Date().toISOString()` em colunas `DataTypes.TEXT`.
- **SQLite sem `returning: true`:** operações de `update` sempre consultam o registro atualizado via `findByPk`.
- **Exclusão segura de usuários:** `UsuarioSchema.deletarColaborador` remove os registros vinculados em `login` antes de excluir o usuário.
- **Restauração transacional:** `POST /configuracao/restaurar` usa `db.transaction` para restaurar as tabelas operacionais de forma atômica preservando `usuario` e `login`.
- **Produção gravável:** em Electron empacotado, `db.sqlite` é copiado para `app.getPath('userData')` e `db.sqlite` local está no `.gitignore`.
