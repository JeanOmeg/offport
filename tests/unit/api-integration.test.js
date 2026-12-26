const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')
const os = require('os')
const fs = require('fs')
const bcrypt = require('bcrypt')

const db_temp = path.join(os.tmpdir(), `offport-integration-${Date.now()}.sqlite`)
process.env.NODE_ENV = 'test'
process.env.OFFPORT_MANUAL_START = 'true'
process.env.DB_STORAGE_PATH = db_temp
process.env.AUTH_SECRET = 'segredo-integracao-offport-2026-chave-forte'

const app_server = require(path.resolve(process.cwd(), '.test-build/app_server.js')).default
const { db, inicializarBanco, fecharBanco } = require(path.resolve(process.cwd(), '.test-build/util/db.js'))
const { TipoUsuarioModel } = require(path.resolve(process.cwd(), '.test-build/models/tipo-usuario/tipo-usuario-model.js'))
const { UsuarioModel } = require(path.resolve(process.cwd(), '.test-build/models/usuario/usuario-model.js'))
const { CondominioModel } = require(path.resolve(process.cwd(), '.test-build/models/condominio/condominio-model.js'))
const { ConfiguracaoModel } = require(path.resolve(process.cwd(), '.test-build/models/configuracao/configuracao-model.js'))
const { resetarRateLimitLogin } = require(path.resolve(process.cwd(), '.test-build/middlewares/auth-middleware.js'))

let server
let base_url = ''
let token_sindico = ''
let token_controlador = ''
let id_sindico = 0

async function reqJson (rota, opcoes = {}) {
  const res = await fetch(`${base_url}${rota}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(opcoes.headers || {})
    }
  })
  const texto = await res.text()
  let body = null
  try {
    body = texto ? JSON.parse(texto) : null
  } catch {
    body = texto
  }
  return { status: res.status, headers: res.headers, body }
}

test.before(async () => {
  await db.sync({ force: true })
  await inicializarBanco()

  await TipoUsuarioModel.bulkCreate([
    { id: 1, role: 'Controlador', data_criacao: new Date().toISOString() },
    { id: 2, role: 'Síndico', data_criacao: new Date().toISOString() }
  ])

  const hash = await bcrypt.hash('123456', 6)
  const sindico = await UsuarioModel.create({
    id_tipo_usuario: 2,
    nome: 'Síndico Integração',
    login: 'sindico_int',
    senha: hash,
    email: 'sindico_int@teste.com',
    telefone: '41999990001',
    endereco: 'Rua A, 1',
    bairro: 'Centro',
    cidade: 'Curitiba',
    funcao: 'Síndico',
    turno: 'Comercial',
    empresa: 'Condomínio Teste',
    token_version: 1,
    data_criacao: new Date().toISOString()
  })
  id_sindico = sindico.id

  await UsuarioModel.create({
    id_tipo_usuario: 1,
    nome: 'Porteiro Integração',
    login: 'porteiro_int',
    senha: hash,
    email: 'porteiro_int@teste.com',
    telefone: '41999990002',
    endereco: 'Rua B, 2',
    bairro: 'Centro',
    cidade: 'Curitiba',
    funcao: 'Controlador de Acesso',
    turno: 'Noturno',
    empresa: 'Condomínio Teste',
    token_version: 1,
    data_criacao: new Date().toISOString()
  })

  await CondominioModel.create({
    nome: 'Condomínio Integração',
    endereco: 'Av. Brasil, 500',
    bairro: 'Centro',
    cidade: 'Curitiba',
    estado: 'PR',
    tipo: 'Residencial',
    qtd_apartamento: 40,
    qtd_bloco: 2,
    telefone_condominio: '4133334444',
    email_condominio: 'contato@condominio.com',
    data_criacao: new Date().toISOString()
  })

  await new Promise((resolve) => {
    server = app_server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      base_url = `http://127.0.0.1:${addr.port}`
      resolve()
    })
  })
})

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve))
  }
  await fecharBanco()
  for (const arq of [db_temp, `${db_temp}-wal`, `${db_temp}-shm`, `${db_temp}.bak`]) {
    if (fs.existsSync(arq)) {
      try { fs.unlinkSync(arq) } catch { /* ignora */ }
    }
  }
})

test('HTTP segurança: headers, 404 JSON, JSON malformado e CORS', async () => {
  const r404 = await reqJson('/rota-inexistente')
  assert.equal(r404.status, 404)
  assert.equal(r404.headers.get('x-powered-by'), null)
  assert.equal(r404.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(r404.headers.get('x-frame-options'), 'DENY')
  assert.ok(r404.body.erro)

  const res_invalido = await fetch(`${base_url}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{json_quebrado'
  })
  assert.equal(res_invalido.status, 400)

  const res_cors = await fetch(`${base_url}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example.com' },
    body: JSON.stringify({ login: 'x', senha: 'y' })
  })
  assert.equal(res_cors.status, 403)
})

test('Auth: login válido, login inválido, logout autenticado e revogação', async () => {
  resetarRateLimitLogin()

  const r_inv = await reqJson('/login', {
    method: 'POST',
    body: JSON.stringify({ login: 'sindico_int', senha: 'errada' })
  })
  assert.equal(r_inv.status, 401)

  const r_sind = await reqJson('/login', {
    method: 'POST',
    body: JSON.stringify({ login: 'sindico_int', senha: '123456' })
  })
  assert.equal(r_sind.status, 200)
  assert.ok(r_sind.body.token)
  token_sindico = r_sind.body.token

  const r_ctrl = await reqJson('/login', {
    method: 'POST',
    body: JSON.stringify({ login: 'porteiro_int', senha: '123456' })
  })
  assert.equal(r_ctrl.status, 200)
  token_controlador = r_ctrl.body.token

  // Logout sem token deve retornar 401
  const r_logout_sem = await reqJson('/logout', { method: 'POST' })
  assert.equal(r_logout_sem.status, 401)

  // Login extra + logout revoga token
  const r_extra = await reqJson('/login', {
    method: 'POST',
    body: JSON.stringify({ login: 'porteiro_int', senha: '123456' })
  })
  const r_logout = await reqJson('/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${r_extra.body.token}` }
  })
  assert.equal(r_logout.status, 200)

  const r_pos_logout = await reqJson('/visitante', {
    headers: { Authorization: `Bearer ${r_extra.body.token}` }
  })
  assert.equal(r_pos_logout.status, 401)
})

test('RBAC e Configuracao: Controlador não vê SMTP nem acessa rotas admin; smtp_pass criptografada no DB', async () => {
  const r_forb = await reqJson('/usuario', {
    headers: { Authorization: `Bearer ${token_controlador}` }
  })
  assert.equal(r_forb.status, 403)

  const r_put_cfg = await reqJson('/configuracao', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({
      nome_portaria: 'Portaria Central',
      tempo_alerta_horas: 10,
      smtp_host: 'smtp.teste.local',
      smtp_port: 587,
      smtp_user: 'portaria@teste.local',
      smtp_pass: 'segredo-smtp-123'
    })
  })
  assert.equal(r_put_cfg.status, 200)
  assert.equal(r_put_cfg.body.smtp_pass, undefined)
  assert.equal(r_put_cfg.body.smtp_pass_configurada, true)

  // Verifica no SQLite que smtp_pass está criptografada
  const raw_cfg = await ConfiguracaoModel.findOne({ raw: true })
  assert.ok(String(raw_cfg.smtp_pass).startsWith('enc:v1:'))
  assert.notEqual(raw_cfg.smtp_pass, 'segredo-smtp-123')

  // Controlador não recebe dados SMTP
  const r_cfg_ctrl = await reqJson('/configuracao', {
    headers: { Authorization: `Bearer ${token_controlador}` }
  })
  assert.equal(r_cfg_ctrl.status, 200)
  assert.equal(r_cfg_ctrl.body.smtp_host, undefined)
  assert.equal(r_cfg_ctrl.body.smtp_user, undefined)
  assert.equal(r_cfg_ctrl.body.smtp_pass_configurada, undefined)
})

test('Validações de API: reservas com conflito no POST e PUT, horários inválidos, placa e autoexclusão', async () => {
  // Reserva com horário invertido
  const r_hora = await reqJson('/reserva', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({
      area: 'Salão de Festas',
      morador: 'João',
      apartamento: 101,
      data_reserva: '2027-08-20',
      horario_inicio: '18:00',
      horario_fim: '10:00'
    })
  })
  assert.equal(r_hora.status, 400)

  // Reserva válida (201)
  const r_res1 = await reqJson('/reserva', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({
      area: 'Salão de Festas',
      morador: 'João',
      apartamento: 101,
      data_reserva: '2027-08-20',
      horario_inicio: '10:00',
      horario_fim: '14:00'
    })
  })
  assert.equal(r_res1.status, 201)

  // Conflito no POST (409)
  const r_conflito = await reqJson('/reserva', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({
      area: 'Salão de Festas',
      morador: 'Maria',
      apartamento: 102,
      data_reserva: '2027-08-20',
      horario_inicio: '12:00',
      horario_fim: '16:00'
    })
  })
  assert.equal(r_conflito.status, 409)

  // Segunda reserva em outra data e tentativa de mover via PUT para data conflitante (409)
  const r_res2 = await reqJson('/reserva', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({
      area: 'Salão de Festas',
      morador: 'Maria',
      apartamento: 102,
      data_reserva: '2027-08-21',
      horario_inicio: '12:00',
      horario_fim: '16:00'
    })
  })
  assert.equal(r_res2.status, 201)

  const r_put_conflito = await reqJson(`/reserva/${r_res2.body.id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({
      area: 'Salão de Festas',
      morador: 'Maria',
      apartamento: 102,
      data_reserva: '2027-08-20',
      horario_inicio: '12:00',
      horario_fim: '16:00'
    })
  })
  assert.equal(r_put_conflito.status, 409)

  // Garagem com placa inválida -> 400
  const r_placa = await reqJson('/garagem', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify({ vaga: 'G-01', placa: 'INVALIDA' })
  })
  assert.equal(r_placa.status, 400)

  // Autoexclusão bloqueada -> 400
  const r_self = await reqJson(`/usuario/${id_sindico}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token_sindico}` }
  })
  assert.equal(r_self.status, 400)
})

test('Token version: alterar senha invalida token antigo e renova token atual', async () => {
  const token_antigo = token_sindico
  const r_alt = await reqJson('/usuario/alterar-senha', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token_antigo}` },
    body: JSON.stringify({ senha_atual: '123456', nova_senha: 'novaSenha2026' })
  })
  assert.equal(r_alt.status, 200)
  assert.ok(r_alt.body.token)

  // Token antigo agora deve falhar com 401
  const r_velho = await reqJson('/usuario/me', {
    headers: { Authorization: `Bearer ${token_antigo}` }
  })
  assert.equal(r_velho.status, 401)

  // Novo token continua funcionando
  token_sindico = r_alt.body.token
  const r_novo = await reqJson('/usuario/me', {
    headers: { Authorization: `Bearer ${token_sindico}` }
  })
  assert.equal(r_novo.status, 200)
  assert.equal(r_novo.body.senha, undefined)
})

test('Backup/Restaurar transacional com sanitização e Dashboard otimizado', async () => {
  const r_bak = await reqJson('/configuracao/backup', {
    headers: { Authorization: `Bearer ${token_sindico}` }
  })
  assert.equal(r_bak.status, 200)
  assert.ok(Array.isArray(r_bak.body.reservas))

  const r_rest = await reqJson('/configuracao/restaurar', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token_sindico}` },
    body: JSON.stringify(r_bak.body)
  })
  assert.equal(r_rest.status, 200)
  assert.equal(r_rest.body.ok, true)

  const r_dash = await reqJson('/dashboard/resumo', {
    headers: { Authorization: `Bearer ${token_sindico}` }
  })
  assert.equal(r_dash.status, 200)
  assert.equal(typeof r_dash.body.total_usuarios, 'number')
})
