import bcrypt from 'bcrypt'
import { Op } from 'sequelize'
import * as dotenv from 'dotenv'
import { IUsuario } from '../../interfaces/usuario/usuario-interface'
import { UsuarioModel } from '../../models/usuario/usuario-model'
import { LoginModel } from '../../models/login/login-model'

dotenv.config()

function obterSalt (): number {
  const salt = Number(process.env.SALT)
  return Number.isInteger(salt) && salt >= 4 && salt <= 14 ? salt : 10
}

function removerSenha (usuario: any): IUsuario {
  if (!usuario) {
    return usuario
  }
  const plain = usuario.get ? usuario.get({ plain: true }) : { ...usuario }
  delete plain.senha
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
      data_criacao: new Date().toISOString()
    })
    return removerSenha(criado)
  }

  async editarColaborador (id: number, dados_edicao: Partial<IUsuario>): Promise<IUsuario> {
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

    if (dados_edicao.senha && String(dados_edicao.senha).trim()) {
      payload.senha = await bcrypt.hash(String(dados_edicao.senha), obterSalt())
    }

    await UsuarioModel.update(payload, { where: { id } })
    const atualizado = await UsuarioModel.findByPk(id, {
      attributes: { exclude: ['senha'] },
      raw: true
    })
    if (!atualizado) {
      throw new Error('Usuário não encontrado')
    }
    return atualizado as IUsuario
  }

  async alterarSenha (id: number, senha_atual: string, nova_senha: string): Promise<void> {
    const usuario = await UsuarioModel.findByPk(id, { raw: true })
    if (!usuario) {
      throw new Error('Usuário não encontrado')
    }
    const confere = await bcrypt.compare(senha_atual, usuario.senha)
    if (!confere) {
      throw new Error('Senha atual incorreta')
    }
    const novo_hash = await bcrypt.hash(nova_senha, obterSalt())
    await UsuarioModel.update(
      { senha: novo_hash, data_edicao: new Date().toISOString() },
      { where: { id } }
    )
  }

  async definirSenhaPorAdmin (id: number, nova_senha: string): Promise<void> {
    const usuario = await UsuarioModel.findByPk(id, { raw: true })
    if (!usuario) {
      throw new Error('Usuário não encontrado')
    }
    const novo_hash = await bcrypt.hash(nova_senha, obterSalt())
    await UsuarioModel.update(
      { senha: novo_hash, data_edicao: new Date().toISOString() },
      { where: { id } }
    )
  }

  async resetarSenhaPadrao (id: number): Promise<string> {
    const senha_padrao = process.env.SENHA_PADRAO || '123456'
    await this.definirSenhaPorAdmin(id, senha_padrao)
    return senha_padrao
  }

  async deletarColaborador (id: number): Promise<number> {
    await LoginModel.destroy({ where: { id_usuario: id } })
    return await UsuarioModel.destroy({ where: { id } })
  }

  async listarPorEmailELogin (email: string, login: string, ignorar_id?: number): Promise<IUsuario | null> {
    const condicoes: any[] = [{ email }, { login }]
    const where: any = { [Op.or]: condicoes }
    if (ignorar_id) {
      where.id = { [Op.ne]: ignorar_id }
    }
    return await UsuarioModel.findOne({
      where,
      attributes: { exclude: ['senha'] },
      raw: true
    })
  }

  async listarColaboradorPorLogin (login: string): Promise<IUsuario> {
    return await UsuarioModel.findOne({
      where: { login },
      raw: true
    })
  }

  async listarTodos (): Promise<IUsuario[]> {
    return await UsuarioModel.findAll({
      attributes: { exclude: ['senha'] },
      order: [['id', 'DESC']],
      raw: true
    })
  }
}

export const usuario_schema = new UsuarioSchema()
