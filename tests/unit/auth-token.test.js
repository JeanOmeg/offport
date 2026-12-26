const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('crypto')

// Testes unitários de geração/verificação de token HMAC (mesmo algoritmo de src-backend/util/auth-token.ts)
function criarToken (payload, segredo) {
  const corpo = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto.createHmac('sha256', segredo).update(corpo).digest('base64url')
  return `${corpo}.${sig}`
}

function validarToken (token, segredo) {
  const [corpo, sig] = String(token || '').split('.')
  if (!corpo || !sig) return null
  const esperada = crypto.createHmac('sha256', segredo).update(corpo).digest('base64url')
  if (sig !== esperada) return null
  const payload = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8'))
  if (!payload.exp || Date.now() > payload.exp) return null
  return payload
}

test('token HMAC válido deve ser aceito e retornar payload', () => {
  const segredo = 'segredo-teste'
  const token = criarToken({ id_usuario: 1, id_tipo_usuario: 2, login: 'sindico', exp: Date.now() + 60000 }, segredo)
  const verificado = validarToken(token, segredo)
  assert.equal(verificado.login, 'sindico')
  assert.equal(verificado.id_tipo_usuario, 2)
})

test('token adulterado ou expirado deve ser rejeitado', () => {
  const segredo = 'segredo-teste'
  const valido = criarToken({ id_usuario: 1, exp: Date.now() + 60000 }, segredo)
  const adulterado = `${valido}x`
  assert.equal(validarToken(adulterado, segredo), null)

  const expirado = criarToken({ id_usuario: 1, exp: Date.now() - 1000 }, segredo)
  assert.equal(validarToken(expirado, segredo), null)
})
