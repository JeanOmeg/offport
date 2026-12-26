import * as bcrypt from 'bcrypt'
import { ILogin } from '../../../interfaces/login/login-interface'
import { LoginSchema } from '../../../schemas/login/login-schema'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { gerarToken } from '../../../util/auth-token'

export async function fazerLoginService (login_schema: LoginSchema, colaborador_schema: UsuarioSchema, dados_login: ILogin): Promise<any> {
  if (!dados_login || !dados_login.login || !dados_login.senha) {
    throw new Error('Informe login e senha')
  }

  const usuario = await colaborador_schema.listarColaboradorPorLogin(dados_login.login)

  if (!usuario) {
    throw new Error('Login ou senha inválidos')
  }

  const comparacao = await bcrypt.compare(dados_login.senha, usuario.senha)
  if (!comparacao) {
    throw new Error('Login ou senha inválidos')
  }

  const dados = await login_schema.logarUsuario(usuario)
  const token = gerarToken({
    id_usuario: Number(usuario.id),
    id_tipo_usuario: Number(usuario.id_tipo_usuario),
    login: usuario.login,
    nome: usuario.nome
  })

  const resultado = dados.dataValues ? { ...dados.dataValues } : { ...dados }
  resultado.nome = usuario.nome
  resultado.token = token
  return resultado
}
