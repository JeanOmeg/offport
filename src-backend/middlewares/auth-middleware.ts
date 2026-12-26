import { NextFunction, Request, Response } from 'express'
import { ITokenPayload, verificarToken } from '../util/auth-token'
import { UsuarioModel } from '../models/usuario/usuario-model'

export interface AuthenticatedRequest extends Request {
  usuario?: ITokenPayload
  token?: string
}

const JANELA_RATE_LIMIT_MS = 15 * 60 * 1000
const MAX_TENTATIVAS_LOGIN = 15
const tentativas_login = new Map<string, { contagem: number; expira_em: number }>()

export function resetarRateLimitLogin (): void {
  tentativas_login.clear()
}

export function rateLimitLoginMiddleware (req: Request, res: Response, next: NextFunction) {
  const agora = Date.now()
  const ip = req.ip || req.socket?.remoteAddress || 'local'
  const login = String(req.body?.login || '').trim().toLowerCase()
  const chave = `${ip}:${login}`

  for (const [k, v] of tentativas_login.entries()) {
    if (agora > v.expira_em) {
      tentativas_login.delete(k)
    }
  }

  const registro = tentativas_login.get(chave)
  if (registro && registro.contagem >= MAX_TENTATIVAS_LOGIN && agora <= registro.expira_em) {
    const segundos = Math.max(1, Math.ceil((registro.expira_em - agora) / 1000))
    res.setHeader('Retry-After', String(segundos))
    return res.status(429).json({
      erro: 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.'
    })
  }

  const on_finish = () => {
    res.removeListener('finish', on_finish)
    if (res.statusCode === 200) {
      tentativas_login.delete(chave)
    } else if (res.statusCode === 401 || res.statusCode === 400) {
      const atual = tentativas_login.get(chave)
      if (!atual || agora > atual.expira_em) {
        tentativas_login.set(chave, { contagem: 1, expira_em: agora + JANELA_RATE_LIMIT_MS })
      } else {
        atual.contagem += 1
      }
    }
  }

  res.on('finish', on_finish)
  return next()
}

export function extrairBearerToken (req: Request): string {
  const auth = req.headers?.authorization || ''
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim()
  }
  return ''
}

export async function autenticarMiddleware (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const token = extrairBearerToken(req)
  const payload = verificarToken(token)

  if (!payload) {
    return res.status(401).json({ erro: 'Não autorizado. Faça login novamente.' })
  }

  try {
    const usuario = await UsuarioModel.findByPk(payload.id_usuario, {
      attributes: ['id', 'id_tipo_usuario', 'token_version']
    })
    if (!usuario) {
      return res.status(401).json({ erro: 'Sessão inválida. Faça login novamente.' })
    }
    const versao_banco = Number(usuario.token_version || 1)
    const versao_token = Number(payload.token_version || 1)
    if (versao_banco !== versao_token || Number(usuario.id_tipo_usuario) !== Number(payload.id_tipo_usuario)) {
      return res.status(401).json({ erro: 'Sessão expirada após alteração de conta. Faça login novamente.' })
    }
  } catch {
    return res.status(500).json({ erro: 'Erro ao validar sessão.' })
  }

  req.usuario = payload
  req.token = token
  return next()
}

export function autorizarPerfisMiddleware (perfis_permitidos: number[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const usuario = req.usuario
    if (!usuario) {
      return res.status(401).json({ erro: 'Não autorizado.' })
    }
    if (!perfis_permitidos.includes(Number(usuario.id_tipo_usuario))) {
      return res.status(403).json({ erro: 'Permissão insuficiente para esta ação.' })
    }
    return next()
  }
}
