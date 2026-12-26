import { LoginSchema } from '../../../schemas/login/login-schema'
import { fazerLoginService } from '../service/fazer-login-service'
import { ILogin } from '../../../interfaces/login/login-interface'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { revogarToken } from '../../../util/auth-token'
import { extrairBearerToken } from '../../../middlewares/auth-middleware'

const login_schema = new LoginSchema()
const colaborador_schema = new UsuarioSchema()

export const LoginController = {
  async fazerLogin (req: any, res: any) {
    try {
      const dados_login: ILogin = req.body
      const usuario = await fazerLoginService(login_schema, colaborador_schema, dados_login)
      return res.status(200).json(usuario)
    } catch (error: any) {
      return res.status(401).json({ erro: error?.message || 'Credenciais inválidas' })
    }
  },

  async fazerLogout (req: any, res: any) {
    const token = extrairBearerToken(req)
    revogarToken(token)
    return res.status(200).json({ ok: true })
  }
}
