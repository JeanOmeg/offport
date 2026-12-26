import { Response } from 'express'
import { IUsuario } from '../../../interfaces/usuario/usuario-interface'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { usuarioListarTodosService } from '../service/usuario-listar-todos-service'
import { usuarioSalvarService } from '../service/usuario-salvar-service'
import { AuthenticatedRequest } from '../../../middlewares/auth-middleware'
import { AppError, tratarErroHttp } from '../../../util/app-error'
import { extrairPaginacao, validarIdPositivo } from '../../../util/validacao-util'
import { gerarToken } from '../../../util/auth-token'

const usuario_schema = new UsuarioSchema()
const TAMANHO_MINIMO_SENHA = 6

export const UsuarioController = {
  async usuarioListarTodos (req: AuthenticatedRequest, res: Response) {
    try {
      const lista_usuario = await usuarioListarTodosService(usuario_schema, extrairPaginacao(req.query))
      return res.status(200).json(lista_usuario)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao listar usuários.')
    }
  },

  async usuarioCadastrar (req: AuthenticatedRequest, res: Response) {
    try {
      const dados_criacao: IUsuario = req.body
      const usuario_cadastrado = await usuarioSalvarService(usuario_schema, dados_criacao)
      return res.status(201).json(usuario_cadastrado)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao salvar usuário.')
    }
  },

  async usuarioEditar (req: AuthenticatedRequest, res: Response) {
    try {
      const id = validarIdPositivo(req.params.id)
      const dados_edicao: IUsuario = { ...req.body, id }
      const usuario_editado = await usuarioSalvarService(usuario_schema, dados_edicao)
      return res.status(200).json(usuario_editado)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao editar usuário.')
    }
  },

  async usuarioDeletar (req: AuthenticatedRequest, res: Response) {
    try {
      const id = validarIdPositivo(req.params.id)
      if (req.usuario?.id_usuario === id) {
        throw new AppError(400, 'Não é possível excluir o próprio usuário logado.')
      }
      const removidos = await usuario_schema.deletarColaborador(id)
      if (!removidos) {
        throw new AppError(404, 'Usuário não encontrado.')
      }
      return res.status(200).json({ ok: true, id })
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao excluir usuário.')
    }
  },

  async alterarSenha (req: AuthenticatedRequest, res: Response) {
    try {
      const id = Number(req.usuario?.id_usuario)
      const { senha_atual, nova_senha } = req.body || {}
      if (!senha_atual || !nova_senha || String(nova_senha).length < TAMANHO_MINIMO_SENHA) {
        throw new AppError(400, `Informe a senha atual e uma nova senha com pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`)
      }
      const nova_versao = await usuario_schema.alterarSenha(id, String(senha_atual), String(nova_senha))
      const token = gerarToken({
        id_usuario: id,
        id_tipo_usuario: Number(req.usuario?.id_tipo_usuario),
        login: String(req.usuario?.login || ''),
        nome: String(req.usuario?.nome || ''),
        token_version: nova_versao
      })
      return res.status(200).json({ ok: true, token })
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao alterar senha.')
    }
  },

  async alterarSenhaUsuario (req: AuthenticatedRequest, res: Response) {
    try {
      const id = validarIdPositivo(req.params.id)
      const { nova_senha } = req.body || {}
      if (!nova_senha || String(nova_senha).length < TAMANHO_MINIMO_SENHA) {
        throw new AppError(400, `A nova senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`)
      }
      await usuario_schema.definirSenhaPorAdmin(id, String(nova_senha))
      return res.status(200).json({ ok: true })
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao alterar senha do usuário.')
    }
  },

  async resetarSenhaUsuario (req: AuthenticatedRequest, res: Response) {
    try {
      const id = validarIdPositivo(req.params.id)
      const senha_padrao = await usuario_schema.resetarSenhaPadrao(id)
      return res.status(200).json({ ok: true, senha_padrao })
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao resetar senha do usuário.')
    }
  }
}
