import * as bcrypt from 'bcrypt'
import { ILogin } from '../../../interfaces/login/login-interface'
import { LoginSchema } from '../../../schemas/login/login-schema'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { gerarToken } from '../../../util/auth-token'
import { AppError } from '../../../util/app-error'

export async function fazerLoginService (
  login_schema: LoginSchema,
  colaborador_schema: UsuarioSchema,
  dados_login: ILogin
): Promise<any> {
  const login_limpo = String(dados_login?.login || '').trim()
  const senha = String(dados_login?.senha || '')

  if (!login_limpo || !senha) {
    throw new AppError(400, 'Informe login e senha.')
  }

  const usuario = await colaborador_schema.listarColaboradorPorLogin(login_limpo)

  if (!usuario) {
    throw new AppError(401, 'Login ou senha inválidos.')
  }

  const comparacao = await bcrypt.compare(senha, usuario.senha)
  if (!comparacao) {
    throw new AppError(401, 'Login ou senha inválidos.')
  }

  const dados = await login_schema.logarUsuario(usuario)
  const token = gerarToken({
    id_usuario: Number(usuario.id),
    id_tipo_usuario: Number(usuario.id_tipo_usuario),
    login: usuario.login,
    nome: usuario.nome,
    token_version: Number(usuario.token_version || 1)
  })

  const resultado = { ...dados }
  resultado.nome = usuario.nome
  resultado.token = token
  return resultado
}
