import crypto from 'crypto'

export interface ITokenPayload {
  id_usuario: number
  id_tipo_usuario: number
  login: string
  nome: string
  exp: number
}

const tokens_revogados = new Set<string>()
const DURACAO_TOKEN_MS = 24 * 60 * 60 * 1000

function obterSegredo (): string {
  return process.env.AUTH_SECRET || 'offport-local-secret-key-v1'
}

function base64UrlEncode (valor: string): string {
  return Buffer.from(valor, 'utf8')
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlDecode (valor: string): string {
  const pad = valor.length % 4 === 0 ? '' : '='.repeat(4 - (valor.length % 4))
  const normalizado = valor.replace(/-/g, '+').replace(/_/g, '/') + pad
  return Buffer.from(normalizado, 'base64').toString('utf8')
}

export function gerarToken (dados: Omit<ITokenPayload, 'exp'>): string {
  const payload: ITokenPayload = {
    ...dados,
    exp: Date.now() + DURACAO_TOKEN_MS
  }
  const corpo = base64UrlEncode(JSON.stringify(payload))
  const assinatura = crypto
    .createHmac('sha256', obterSegredo())
    .update(corpo)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${corpo}.${assinatura}`
}

export function verificarToken (token: string): ITokenPayload | null {
  if (!token || tokens_revogados.has(token)) {
    return null
  }

  const partes = token.split('.')
  if (partes.length !== 2) {
    return null
  }

  const [corpo, assinatura_recebida] = partes
  const assinatura_esperada = crypto
    .createHmac('sha256', obterSegredo())
    .update(corpo)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  const buf_recebida = Buffer.from(assinatura_recebida)
  const buf_esperada = Buffer.from(assinatura_esperada)
  if (buf_recebida.length !== buf_esperada.length || !crypto.timingSafeEqual(buf_recebida, buf_esperada)) {
    return null
  }

  try {
    const payload = JSON.parse(base64UrlDecode(corpo)) as ITokenPayload
    if (!payload.exp || Date.now() > payload.exp) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

export function revogarToken (token: string): void {
  if (token) {
    tokens_revogados.add(token)
  }
}
