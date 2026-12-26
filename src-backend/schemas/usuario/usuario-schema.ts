import bcrypt from 'bcrypt'
import crypto from 'crypto'
import { Op } from 'sequelize'
import { IUsuario } from '../../interfaces/usuario/usuario-interface'
import { UsuarioModel } from '../../models/usuario/usuario-model'
import { LoginModel } from '../../models/login/login-model'
import { db } from '../../util/db'
import { AppError } from '../../util/app-error'

function obterSalt (): number {
  const salt = Number(process.env.SALT)
  return Number.isInteger(salt) && salt >= 4 && salt <= 14 ? salt : 10
}

function removerCamposSensiveis (usuario: any): IUsuario {
  if (!usuario) {
    return usuario
  }
  const plain = usuario.get ? usuario.get({ plain: true }) : { ...usuario }
  delete plain.senha
  delete plain.token_version
  return plain as IUsuario
}

export class UsuarioSchema {
  schema () {
    return UsuarioModel
  }

  async salvarColaborador (dados_criacao: IUsuario): Promise<IUsuario> {
    const senha_hash = await bcrypt.hash(dados_criacao.senha, obterSalt())
    const criado = await UsuarioModel.create({
      id_tipo_usuario: Number(dados_criacao.id_tipo_usuario) || 1,
      nome: String(dados_criacao.nome).trim(),
      email: String(dados_criacao.email).trim(),
      login: String(dados_criacao.login).trim(),
      senha: senha_hash,
      telefone: String(dados_criacao.telefone).trim(),
      endereco: String(dados_criacao.endereco).trim(),
      bairro: String(dados_criacao.bairro || 'Não informado').trim(),
      cidade: String(dados_criacao.cidade || 'Não informada').trim(),
      funcao: String(dados_criacao.funcao || 'Controlador de Acesso').trim(),
      turno: String(dados_criacao.turno || 'Comercial').trim(),
      empresa: String(dados_criacao.empresa || 'Condomínio').trim(),
      observacao: dados_criacao.observacao ? String(dados_criacao.observacao) : '',
      token_version: 1,
      data_criacao: new Date().toISOString()
    })
    return removerCamposSensiveis(criado)
  }

  async editarColaborador (id: number, dados_edicao: Partial<IUsuario>): Promise<IUsuario> {
    const existente = await UsuarioModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Usuário não encontrado.')
    }

    const payload: Record<string, any> = {
      data_edicao: new Date().toISOString()
    }

    const campos = ['id_tipo_usuario', 'nome', 'email', 'login', 'telefone', 'endereco', 'bairro', 'cidade', 'funcao', 'turno', 'empresa', 'observacao']
    for (const campo of campos) {
      if ((dados_edicao as any)[campo] !== undefined) {
        payload[campo] = campo === 'id_tipo_usuario'
          ? Number((dados_edicao as any)[campo])
          : String((dados_edicao as any)[campo]).trim()
      }
    }

    let invalidar_sessoes = false
    if (dados_edicao.senha && String(dados_edicao.senha).trim()) {
      payload.senha = await bcrypt.hash(String(dados_edicao.senha), obterSalt())
      invalidar_sessoes = true
    }
    if (
      payload.id_tipo_usuario !== undefined &&
      Number(payload.id_tipo_usuario) !== Number(existente.id_tipo_usuario)
    ) {
      invalidar_sessoes = true
    }
    if (invalidar_sessoes) {
      payload.token_version = Number(existente.token_version || 1) + 1
    }

    await UsuarioModel.update(payload, { where: { id } })
    const atualizado = await UsuarioModel.findByPk(id, {
      attributes: { exclude: ['senha', 'token_version'] },
      raw: true
    })
    return atualizado as IUsuario
  }

  async alterarSenha (id: number, senha_atual: string, nova_senha: string): Promise<number> {
    const usuario = await UsuarioModel.findByPk(id, { raw: true })
    if (!usuario) {
      throw new AppError(404, 'Usuário não encontrado.')
    }
    const confere = await bcrypt.compare(senha_atual, usuario.senha)
    if (!confere) {
      throw new AppError(400, 'Senha atual incorreta.')
    }
    const novo_hash = await bcrypt.hash(nova_senha, obterSalt())
    const nova_versao = Number(usuario.token_version || 1) + 1
    await UsuarioModel.update(
      {
        senha: novo_hash,
        token_version: nova_versao,
        data_edicao: new Date().toISOString()
      },
      { where: { id } }
    )
    return nova_versao
  }

  async definirSenhaPorAdmin (id: number, nova_senha: string): Promise<void> {
    const usuario = await UsuarioModel.findByPk(id, { raw: true })
    if (!usuario) {
      throw new AppError(404, 'Usuário não encontrado.')
    }
    const novo_hash = await bcrypt.hash(nova_senha, obterSalt())
    await UsuarioModel.update(
      {
        senha: novo_hash,
        token_version: Number(usuario.token_version || 1) + 1,
        data_edicao: new Date().toISOString()
      },
      { where: { id } }
    )
  }

  async resetarSenhaPadrao (id: number): Promise<string> {
    const senha_temporaria = crypto.randomBytes(4).toString('hex')
    await this.definirSenhaPorAdmin(id, senha_temporaria)
    return senha_temporaria
  }

  async deletarColaborador (id: number): Promise<number> {
    return await db.transaction(async (transaction: any) => {
      await LoginModel.destroy({ where: { id_usuario: id }, transaction })
      return await UsuarioModel.destroy({ where: { id }, transaction })
    })
  }

  async listarPorEmailLoginOuTelefone (
    email: string,
    login: string,
    telefone: string,
    ignorar_id?: number
  ): Promise<IUsuario | null> {
    const condicoes: any[] = [{ email }, { login }, { telefone }]
    const where: any = { [Op.or]: condicoes }
    if (ignorar_id) {
      where.id = { [Op.ne]: ignorar_id }
    }
    return await UsuarioModel.findOne({
      where,
      attributes: { exclude: ['senha', 'token_version'] },
      raw: true
    })
  }

  async listarColaboradorPorLogin (login: string): Promise<any> {
    return await UsuarioModel.findOne({
      where: { login },
      raw: true
    })
  }

  async listarTodos (paginacao?: { limit?: number; offset?: number }): Promise<IUsuario[]> {
    return await UsuarioModel.findAll({
      attributes: { exclude: ['senha', 'token_version'] },
      order: [['id', 'DESC']],
      ...(paginacao || {}),
      raw: true
    })
  }
}

export const usuario_schema = new UsuarioSchema()
