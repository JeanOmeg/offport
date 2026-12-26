import { ITokenPayload, verificarToken } from '../util/auth-token'

export function extrairBearerToken (req: any): string {
  const auth = req.headers?.authorization || ''
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim()
  }
  return ''
}

export function autenticarMiddleware (req: any, res: any, next: any) {
  const token = extrairBearerToken(req)
  const payload = verificarToken(token)

  if (!payload) {
    return res.status(401).json({ erro: 'Não autorizado. Faça login novamente.' })
  }

  req.usuario = payload as ITokenPayload
  req.token = token
  return next()
}

export function autorizarPerfisMiddleware (perfis_permitidos: number[]) {
  return (req: any, res: any, next: any) => {
    const usuario = req.usuario as ITokenPayload | undefined
    if (!usuario) {
      return res.status(401).json({ erro: 'Não autorizado.' })
    }
    if (!perfis_permitidos.includes(Number(usuario.id_tipo_usuario))) {
      return res.status(403).json({ erro: 'Permissão insuficiente para esta ação.' })
    }
    return next()
  }
}
