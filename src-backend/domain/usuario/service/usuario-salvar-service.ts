import { IUsuario } from '../../../interfaces/usuario/usuario-interface'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { AppError } from '../../../util/app-error'
import { validarEmail, validarTextoObrigatorio } from '../../../util/validacao-util'

const TAMANHO_MINIMO_SENHA = 6

export async function usuarioSalvarService (usuario_schema: UsuarioSchema, dados_criacao: IUsuario): Promise<IUsuario> {
  const editando = Boolean(dados_criacao.id && Number(dados_criacao.id) > 0)

  const nome = validarTextoObrigatorio(dados_criacao?.nome, 'Nome', 150)
  const email = validarEmail(dados_criacao?.email, true, 'E-mail') as string
  const login = validarTextoObrigatorio(dados_criacao?.login, 'Login', 80)
  const telefone = validarTextoObrigatorio(dados_criacao?.telefone, 'Telefone', 30)
  const endereco = validarTextoObrigatorio(dados_criacao?.endereco, 'Endereço', 250)

  if (!editando && (!dados_criacao?.senha || String(dados_criacao.senha).length < TAMANHO_MINIMO_SENHA)) {
    throw new AppError(400, `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`)
  }
  if (editando && dados_criacao?.senha && String(dados_criacao.senha).length < TAMANHO_MINIMO_SENHA) {
    throw new AppError(400, `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`)
  }

  const dados_normalizados: IUsuario = {
    ...dados_criacao,
    nome,
    email,
    login,
    telefone,
    endereco
  }

  const duplicado = await usuario_schema.listarPorEmailLoginOuTelefone(
    email,
    login,
    telefone,
    editando ? Number(dados_criacao.id) : undefined
  )
  if (duplicado) {
    if (duplicado.login === login) {
      throw new AppError(409, 'Já existe um usuário cadastrado com este login.')
    }
    if (duplicado.email === email) {
      throw new AppError(409, 'Já existe um usuário cadastrado com este e-mail.')
    }
    throw new AppError(409, 'Já existe um usuário cadastrado com este telefone.')
  }

  if (editando) {
    return await usuario_schema.editarColaborador(Number(dados_criacao.id), dados_normalizados)
  }

  return await usuario_schema.salvarColaborador(dados_normalizados)
}
