import { Router, Response } from 'express'
import { RecebidoModel } from '../../models/recebido/recebido-model'
import { AuthenticatedRequest, autenticarMiddleware } from '../../middlewares/auth-middleware'
import { AppError, tratarErroHttp } from '../../util/app-error'
import {
  extrairPaginacao,
  normalizarDataIso,
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarIdPositivo,
  validarInteiroPositivo,
  validarTextoObrigatorio
} from '../../util/validacao-util'

const recebido = Router()
recebido.use('/recebido', autenticarMiddleware)

function extrairRecebido (dados: any, usuario_nome?: string) {
  return {
    destinatario: validarTextoObrigatorio(dados?.destinatario, 'Destinatário', 150),
    apartamento: validarInteiroPositivo(dados?.apartamento, 'Apartamento', true) as number,
    bloco: sanitizarTextoOpcional(dados?.bloco, 30),
    descricao: validarTextoObrigatorio(dados?.descricao, 'Descrição', 500),
    codigo_rastreio: sanitizarTextoOpcional(dados?.codigo_rastreio, 80),
    entregador: sanitizarTextoOpcional(dados?.entregador, 150),
    recebido_por: sanitizarTexto(dados?.recebido_por || usuario_nome || 'Portaria', 150) || 'Portaria',
    status: sanitizarTexto(dados?.status || 'Aguardando retirada', 40) || 'Aguardando retirada',
    retirado_por: sanitizarTextoOpcional(dados?.retirado_por, 150),
    data_recebimento: normalizarDataIso(dados?.data_recebimento, 'Data de recebimento', false) || new Date().toISOString(),
    data_retirada: normalizarDataIso(dados?.data_retirada, 'Data de retirada', false),
    observacao: sanitizarTexto(dados?.observacao, 1000)
  }
}

recebido.get('/recebido', async (req, res) => {
  try {
    const lista = await RecebidoModel.findAll({
      order: [['id', 'DESC']],
      ...extrairPaginacao(req.query),
      raw: true
    })
    return res.status(200).json(lista)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao listar recebidos.')
  }
})

recebido.post('/recebido', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const payload = extrairRecebido(req.body, req.usuario?.nome)
    const criado = await RecebidoModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(201).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao registrar recebido.')
  }
})

recebido.put('/recebido/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const existente = await RecebidoModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Registro não encontrado.')
    }
    const payload = extrairRecebido(req.body, req.usuario?.nome)
    await RecebidoModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await RecebidoModel.findByPk(id, { raw: true })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao atualizar recebido.')
  }
})

recebido.delete('/recebido/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const removidos = await RecebidoModel.destroy({ where: { id } })
    if (!removidos) {
      throw new AppError(404, 'Registro não encontrado.')
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao excluir recebido.')
  }
})

export default recebido
