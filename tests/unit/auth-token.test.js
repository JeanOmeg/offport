const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')

process.env.NODE_ENV = 'test'
process.env.DB_STORAGE_PATH = ':memory:'
process.env.AUTH_SECRET = 'segredo-super-seguro-para-testes-unitarios-offport'

const {
  gerarToken,
  verificarToken,
  revogarToken,
  limparTokensRevogados
} = require(path.resolve(process.cwd(), '.test-build/util/auth-token.js'))

const {
  criptografarTexto,
  descriptografarTexto
} = require(path.resolve(process.cwd(), '.test-build/util/crypto-util.js'))

const {
  validarEmail,
  validarHorarioHHmm,
  validarPlacaOpcional,
  validarInteiroPositivo,
  sanitizarHeaderEmail
} = require(path.resolve(process.cwd(), '.test-build/util/validacao-util.js'))

test('auth-token real: token HMAC válido deve ser aceito e retornar payload completo', () => {
  limparTokensRevogados()
  const token = gerarToken({
    id_usuario: 7,
    id_tipo_usuario: 2,
    login: 'sindico',
    nome: 'Síndico Teste',
    token_version: 3
  })
  const verificado = verificarToken(token)
  assert.ok(verificado)
  assert.equal(verificado.id_usuario, 7)
  assert.equal(verificado.id_tipo_usuario, 2)
  assert.equal(verificado.login, 'sindico')
  assert.equal(verificado.token_version, 3)
})

test('auth-token real: token adulterado, malformado ou expirado deve ser rejeitado', () => {
  limparTokensRevogados()
  const valido = gerarToken({
    id_usuario: 1,
    id_tipo_usuario: 1,
    login: 'porteiro',
    nome: 'Porteiro'
  })
  assert.equal(verificarToken(`${valido}x`), null)
  assert.equal(verificarToken('token.invalido.com.tres.partes'), null)
  assert.equal(verificarToken(''), null)

  const expirado = gerarToken({
    id_usuario: 1,
    id_tipo_usuario: 1,
    login: 'porteiro',
    nome: 'Porteiro'
  }, -1000)
  assert.equal(verificarToken(expirado), null)
})

test('auth-token real: revogarToken deve invalidar token imediatamente', () => {
  limparTokensRevogados()
  const token = gerarToken({
    id_usuario: 2,
    id_tipo_usuario: 2,
    login: 'admin',
    nome: 'Admin'
  })
  assert.ok(verificarToken(token))
  revogarToken(token)
  assert.equal(verificarToken(token), null)
})

test('crypto-util real: criptografarTexto e descriptografarTexto com AES-256-GCM', () => {
  const original = 'MinhaSenhaSMTP#2026!'
  const cifrado = criptografarTexto(original)
  assert.ok(cifrado.startsWith('enc:v1:'))
  assert.notEqual(cifrado, original)
  assert.equal(descriptografarTexto(cifrado), original)
  // Compatibilidade com legado em texto plano
  assert.equal(descriptografarTexto('legado-texto-plano'), 'legado-texto-plano')
})

test('validacao-util real: valida e-mail, placa, horários, inteiros e header SMTP', () => {
  assert.equal(validarEmail('sindico@condominio.com', true), 'sindico@condominio.com')
  assert.throws(() => validarEmail('email-invalido', true))
  assert.throws(() => validarEmail('a@b.com\r\nBcc: evil@x.com', true))

  assert.equal(validarHorarioHHmm('09:30', 'Início'), '09:30')
  assert.throws(() => validarHorarioHHmm('25:99', 'Início'))

  assert.equal(validarPlacaOpcional('abc1d23'), 'ABC1D23')
  assert.equal(validarPlacaOpcional('ABC-1234'), 'ABC-1234')
  assert.throws(() => validarPlacaOpcional('PLACA_INVALIDA'))

  assert.equal(validarInteiroPositivo('101', 'Apto', true), 101)
  assert.throws(() => validarInteiroPositivo('-5', 'Apto', true))
  assert.throws(() => validarInteiroPositivo('101A', 'Apto', true))

  assert.equal(sanitizarHeaderEmail('Portaria "A"\r\nBcc: x'), 'Portaria  A   Bcc: x')
})
