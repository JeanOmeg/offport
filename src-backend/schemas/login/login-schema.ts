import { IUsuario } from '../../interfaces/usuario/usuario-interface'
import { LoginModel } from '../../models/login/login-model'

export class LoginSchema {
  schema () {
    return LoginModel
  }

  async logarUsuario (login: IUsuario): Promise<any> {
    const criado = await LoginModel.create({
      id_tipo_usuario: login.id_tipo_usuario,
      id_usuario: login.id,
      login: login.login
    })
    return criado.get ? criado.get({ plain: true }) : criado
  }
}

export const login_schema = new LoginSchema()
