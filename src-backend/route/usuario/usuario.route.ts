import { Router, Response } from 'express'
import { UsuarioController } from '../../domain/usuario/controller/usuario-controller'
import {
  AuthenticatedRequest,
  autenticarMiddleware,
  autorizarPerfisMiddleware
} from '../../middlewares/auth-middleware'
import { UsuarioModel } from '../../models/usuario/usuario-model'
import { AppError, asyncHandler, tratarErroHttp } from '../../util/app-error'
import {
  sanitizarTexto,
  validarEmail,
  validarTextoObrigatorio
} from '../../util/validacao-util'

const usuario = Router()
const rota = 'usuario'

usuario.get(`/${rota}/me`, autenticarMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const dados = await UsuarioModel.findByPk(Number(req.usuario?.id_usuario), {
      attributes: { exclude: ['senha', 'token_version'] },
      raw: true
    })
    if (!dados) {
      throw new AppError(404, 'Usuário não encontrado.')
    }
    return res.status(200).json(dados)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao carregar perfil.')
  }
})

usuario.put(`/${rota}/me`, autenticarMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.usuario?.id_usuario)
    const existente = await UsuarioModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Usuário não encontrado.')
    }

    const payload: Record<string, any> = {
      nome: req.body.nome !== undefined ? validarTextoObrigatorio(req.body.nome, 'Nome', 150) : existente.nome,
      email: req.body.email !== undefined ? validarEmail(req.body.email, true, 'E-mail') : existente.email,
      telefone: req.body.telefone !== undefined ? validarTextoObrigatorio(req.body.telefone, 'Telefone', 30) : existente.telefone,
      endereco: req.body.endereco !== undefined ? validarTextoObrigatorio(req.body.endereco, 'Endereço', 250) : existente.endereco,
      bairro: req.body.bairro !== undefined ? validarTextoObrigatorio(req.body.bairro, 'Bairro', 120) : existente.bairro,
      cidade: req.body.cidade !== undefined ? validarTextoObrigatorio(req.body.cidade, 'Cidade', 120) : existente.cidade,
      turno: req.body.turno !== undefined ? validarTextoObrigatorio(req.body.turno, 'Turno', 60) : existente.turno,
      observacao: req.body.observacao !== undefined ? sanitizarTexto(req.body.observacao, 1000) : existente.observacao,
      data_edicao: new Date().toISOString()
    }

    await UsuarioModel.update(payload, { where: { id } })
    const atualizado = await UsuarioModel.findByPk(id, {
      attributes: { exclude: ['senha', 'token_version'] },
      raw: true
    })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao atualizar perfil.')
  }
})

usuario.put(`/${rota}/alterar-senha`, autenticarMiddleware, asyncHandler(UsuarioController.alterarSenha))

usuario.get(`/${rota}`, autenticarMiddleware, autorizarPerfisMiddleware([2]), asyncHandler(UsuarioController.usuarioListarTodos))
usuario.post(`/${rota}/cadastro`, autenticarMiddleware, autorizarPerfisMiddleware([2]), asyncHandler(UsuarioController.usuarioCadastrar))
usuario.put(`/${rota}/:id/alterar-senha`, autenticarMiddleware, autorizarPerfisMiddleware([2]), asyncHandler(UsuarioController.alterarSenhaUsuario))
usuario.put(`/${rota}/:id/resetar-senha`, autenticarMiddleware, autorizarPerfisMiddleware([2]), asyncHandler(UsuarioController.resetarSenhaUsuario))
usuario.put(`/${rota}/:id`, autenticarMiddleware, autorizarPerfisMiddleware([2]), asyncHandler(UsuarioController.usuarioEditar))
usuario.delete(`/${rota}/:id`, autenticarMiddleware, autorizarPerfisMiddleware([2]), asyncHandler(UsuarioController.usuarioDeletar))

export default usuario
