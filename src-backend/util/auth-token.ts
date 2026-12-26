import crypto from 'crypto'
import { obterSegredoAplicacao } from './crypto-util'

export interface ITokenPayload {
  id_usuario: number
  id_tipo_usuario: number
  login: string
  nome: string
  token_version?: number
  exp: number
}

const tokens_revogados = new Map<string, number>()
const DURACAO_TOKEN_MS = 24 * 60 * 60 * 1000

function limparTokensExpirados (): void {
  const agora = Date.now()
  for (const [token, exp] of tokens_revogados.entries()) {
    if (agora > exp) {
      tokens_revogados.delete(token)
    }
  }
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

export function gerarToken (dados: Omit<ITokenPayload, 'exp'>, duracao_ms = DURACAO_TOKEN_MS): string {
  const payload: ITokenPayload = {
    ...dados,
    token_version: Number(dados.token_version || 1),
    exp: Date.now() + duracao_ms
  }
  const corpo = base64UrlEncode(JSON.stringify(payload))
  const assinatura = crypto
    .createHmac('sha256', obterSegredoAplicacao())
    .update(corpo)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${corpo}.${assinatura}`
}

export function verificarToken (token: string): ITokenPayload | null {
  if (!token || typeof token !== 'string') {
    return null
  }

  limparTokensExpirados()
  if (tokens_revogados.has(token)) {
    return null
  }

  const partes = token.split('.')
  if (partes.length !== 2) {
    return null
  }

  const [corpo, assinatura_recebida] = partes
  if (!corpo || !assinatura_recebida) {
    return null
  }

  const assinatura_esperada = crypto
    .createHmac('sha256', obterSegredoAplicacao())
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
  const payload = verificarToken(token)
  if (payload) {
    limparTokensExpirados()
    tokens_revogados.set(token, payload.exp)
  }
}

export function limparTokensRevogados (): void {
  tokens_revogados.clear()
}
