import { Router } from 'express'
import { UsuarioController } from '../../domain/usuario/controller/usuario-controller'
import { autenticarMiddleware, autorizarPerfisMiddleware } from '../../middlewares/auth-middleware'
import { UsuarioModel } from '../../models/usuario/usuario-model'

const usuario = Router()
const rota = 'usuario'

usuario.get(`/${rota}/me`, autenticarMiddleware, async (req: any, res) => {
  try {
    const dados = await UsuarioModel.findByPk(Number(req.usuario?.id_usuario), {
      attributes: { exclude: ['senha'] },
      raw: true
    })
    if (!dados) return res.status(404).json({ erro: 'Usuário não encontrado' })
    return res.status(200).json(dados)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao carregar perfil' })
  }
})

usuario.put(`/${rota}/me`, autenticarMiddleware, async (req: any, res) => {
  try {
    const id = Number(req.usuario?.id_usuario)
    const permitidos = ['nome', 'email', 'telefone', 'endereco', 'bairro', 'cidade', 'turno', 'observacao']
    const payload: Record<string, any> = { data_edicao: new Date().toISOString() }
    for (const campo of permitidos) {
      if (req.body[campo] !== undefined) {
        payload[campo] = String(req.body[campo]).trim()
      }
    }
    await UsuarioModel.update(payload, { where: { id } })
    const atualizado = await UsuarioModel.findByPk(id, {
      attributes: { exclude: ['senha'] },
      raw: true
    })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao atualizar perfil' })
  }
})

usuario.put(`/${rota}/alterar-senha`, autenticarMiddleware, async (req, res) => {
  await UsuarioController.alterarSenha(req, res)
})

usuario.get(`/${rota}`, autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  await UsuarioController.usuarioListarTodos(req, res)
})

usuario.post(`/${rota}/cadastro`, autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  await UsuarioController.usuarioCadastrar(req, res)
})

usuario.put(`/${rota}/:id/alterar-senha`, autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  await UsuarioController.alterarSenhaUsuario(req, res)
})

usuario.put(`/${rota}/:id/resetar-senha`, autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  await UsuarioController.resetarSenhaUsuario(req, res)
})

usuario.put(`/${rota}/:id`, autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  await UsuarioController.usuarioEditar(req, res)
})

usuario.delete(`/${rota}/:id`, autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  await UsuarioController.usuarioDeletar(req, res)
})

export default usuario
