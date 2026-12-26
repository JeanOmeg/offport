import { IUsuario } from '../../../interfaces/usuario/usuario-interface'
import { UsuarioSchema } from '../../../schemas/usuario/usuario-schema'
import { usuarioListarTodosService } from '../service/usuario-listar-todos-service'
import { usuarioSalvarService } from '../service/usuario-salvar-service'

const usuario_schema = new UsuarioSchema()

export const UsuarioController = {
  async usuarioListarTodos (_req: any, res: any) {
    try {
      const lista_usuario = await usuarioListarTodosService(usuario_schema)
      return res.status(200).json(lista_usuario)
    } catch (error: any) {
      return res.status(500).json({ erro: error?.message || 'Erro ao listar usuários' })
    }
  },

  async usuarioCadastrar (req: any, res: any) {
    try {
      const dados_criacao: IUsuario = req.body
      const usuario_cadastrado = await usuarioSalvarService(usuario_schema, dados_criacao)
      return res.status(200).json(usuario_cadastrado)
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao salvar usuário' })
    }
  },

  async usuarioEditar (req: any, res: any) {
    try {
      const id = Number(req.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID inválido' })
      }
      const dados_edicao: IUsuario = { ...req.body, id }
      const usuario_editado = await usuarioSalvarService(usuario_schema, dados_edicao)
      return res.status(200).json(usuario_editado)
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao editar usuário' })
    }
  },

  async usuarioDeletar (req: any, res: any) {
    try {
      const id = Number(req.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID inválido' })
      }
      if (req.usuario?.id_usuario === id) {
        return res.status(400).json({ erro: 'Não é possível excluir o próprio usuário logado' })
      }
      const removidos = await usuario_schema.deletarColaborador(id)
      if (!removidos) {
        return res.status(404).json({ erro: 'Usuário não encontrado' })
      }
      return res.status(200).json({ ok: true, id })
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao excluir usuário' })
    }
  },

  async alterarSenha (req: any, res: any) {
    try {
      const id = Number(req.usuario?.id_usuario)
      const { senha_atual, nova_senha } = req.body || {}
      if (!senha_atual || !nova_senha || String(nova_senha).length < 4) {
        return res.status(400).json({ erro: 'Informe a senha atual e uma nova senha com pelo menos 4 caracteres' })
      }
      await usuario_schema.alterarSenha(id, String(senha_atual), String(nova_senha))
      return res.status(200).json({ ok: true })
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao alterar senha' })
    }
  },

  async alterarSenhaUsuario (req: any, res: any) {
    try {
      const id = Number(req.params.id)
      const { nova_senha } = req.body || {}
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID inválido' })
      }
      if (!nova_senha || String(nova_senha).length < 4) {
        return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 4 caracteres' })
      }
      await usuario_schema.definirSenhaPorAdmin(id, String(nova_senha))
      return res.status(200).json({ ok: true })
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao alterar senha do usuário' })
    }
  },

  async resetarSenhaUsuario (req: any, res: any) {
    try {
      const id = Number(req.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID inválido' })
      }
      const senha_padrao = await usuario_schema.resetarSenhaPadrao(id)
      return res.status(200).json({ ok: true, senha_padrao })
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao resetar senha do usuário' })
    }
  }
}
