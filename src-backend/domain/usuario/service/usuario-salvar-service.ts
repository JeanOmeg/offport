import { IUsuario } from '../../../interfaces/usuario/usuario-interface'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'

export async function usuarioSalvarService (usuario_schema: UsuarioSchema, dados_criacao: IUsuario): Promise<IUsuario> {
  const editando = Boolean(dados_criacao.id && Number(dados_criacao.id) > 0)

  if (!dados_criacao.nome || !String(dados_criacao.nome).trim()) {
    throw new Error('Preencha o campo nome corretamente')
  }
  if (!dados_criacao.email || !String(dados_criacao.email).trim()) {
    throw new Error('Preencha o campo email corretamente')
  }
  if (!dados_criacao.login || !String(dados_criacao.login).trim()) {
    throw new Error('Preencha o campo login corretamente')
  }
  if (!editando && (!dados_criacao.senha || String(dados_criacao.senha).length < 4)) {
    throw new Error('A senha deve ter pelo menos 4 caracteres')
  }
  if (!dados_criacao.telefone || !String(dados_criacao.telefone).trim()) {
    throw new Error('Preencha o campo telefone corretamente')
  }
  if (!dados_criacao.endereco || !String(dados_criacao.endereco).trim()) {
    throw new Error('Preencha o campo endereço corretamente')
  }

  const duplicado = await usuario_schema.listarPorEmailELogin(
    dados_criacao.email,
    dados_criacao.login,
    editando ? Number(dados_criacao.id) : undefined
  )
  if (duplicado) {
    throw new Error('E-mail ou login já cadastrado')
  }

  if (editando) {
    return await usuario_schema.editarColaborador(Number(dados_criacao.id), dados_criacao)
  }

  return await usuario_schema.salvarColaborador(dados_criacao)
}
