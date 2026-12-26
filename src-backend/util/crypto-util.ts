import crypto from 'crypto'
import fs from 'fs'
import path from 'path'

let segredo_cache: string | null = null

function resolverCaminhoSegredo (): string | null {
  if (process.env.DB_STORAGE_PATH === ':memory:') {
    return null
  }
  const base_db = process.env.DB_STORAGE_PATH
    ? path.dirname(path.resolve(process.env.DB_STORAGE_PATH))
    : process.cwd()
  return path.join(base_db, '.offport.secret')
}

export function obterSegredoAplicacao (): string {
  const segredo_env = String(process.env.AUTH_SECRET || '').trim()
  if (segredo_env.length >= 16) {
    return segredo_env
  }

  if (segredo_cache) {
    return segredo_cache
  }

  const caminho = resolverCaminhoSegredo()
  if (caminho) {
    try {
      if (fs.existsSync(caminho)) {
        const lido = fs.readFileSync(caminho, 'utf8').trim()
        if (lido.length >= 32) {
          segredo_cache = lido
          return segredo_cache
        }
      }
      const gerado = crypto.randomBytes(32).toString('hex')
      fs.writeFileSync(caminho, gerado, { encoding: 'utf8', mode: 0o600 })
      segredo_cache = gerado
      return segredo_cache
    } catch {
      // Fallback seguro em memória caso o diretório não permita escrita
    }
  }

  segredo_cache = crypto.randomBytes(32).toString('hex')
  return segredo_cache
}

export function resetarCacheSegredo (): void {
  segredo_cache = null
}

function derivarChaveAes (): Buffer {
  return crypto.createHash('sha256').update(obterSegredoAplicacao()).digest()
}

export function criptografarTexto (texto: string): string {
  if (!texto) {
    return ''
  }
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', derivarChaveAes(), iv)
  const encriptado = Buffer.concat([cipher.update(texto, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encriptado.toString('hex')}`
}

export function descriptografarTexto (valor: string): string {
  if (!valor) {
    return ''
  }
  if (!valor.startsWith('enc:v1:')) {
    return valor
  }
  const partes = valor.split(':')
  if (partes.length !== 5) {
    return ''
  }
  const [, , iv_hex, tag_hex, dados_hex] = partes
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      derivarChaveAes(),
      Buffer.from(iv_hex, 'hex')
    )
    decipher.setAuthTag(Buffer.from(tag_hex, 'hex'))
    const decriptado = Buffer.concat([
      decipher.update(Buffer.from(dados_hex, 'hex')),
      decipher.final()
    ])
    return decriptado.toString('utf8')
  } catch {
    return ''
  }
}
