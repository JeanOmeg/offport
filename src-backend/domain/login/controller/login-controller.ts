import { Request, Response } from 'express'
import { LoginSchema } from '../../../schemas/login/login-schema'
import { fazerLoginService } from '../service/fazer-login-service'
import { ILogin } from '../../../interfaces/login/login-interface'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { revogarToken } from '../../../util/auth-token'
import { AuthenticatedRequest, extrairBearerToken } from '../../../middlewares/auth-middleware'
import { tratarErroHttp } from '../../../util/app-error'

const login_schema = new LoginSchema()
const colaborador_schema = new UsuarioSchema()

export const LoginController = {
  async fazerLogin (req: Request, res: Response) {
    try {
      const dados_login: ILogin = req.body
      const usuario = await fazerLoginService(login_schema, colaborador_schema, dados_login)
      return res.status(200).json(usuario)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao processar login.')
    }
  },

  async fazerLogout (req: AuthenticatedRequest, res: Response) {
    const token = req.token || extrairBearerToken(req)
    revogarToken(token)
    return res.status(200).json({ ok: true })
  }
}
