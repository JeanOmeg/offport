import { Router, Response } from 'express'
import { OcorrenciaModel } from '../../models/ocorrencia/ocorrencia-model'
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

const ocorrencia = Router()
ocorrencia.use('/ocorrencia', autenticarMiddleware)

function extrairOcorrencia (dados: any, usuario_nome?: string) {
  return {
    titulo: validarTextoObrigatorio(dados?.titulo, 'Título da ocorrência', 200),
    categoria: sanitizarTexto(dados?.categoria || 'Outros', 60) || 'Outros',
    prioridade: sanitizarTexto(dados?.prioridade || 'Média', 30) || 'Média',
    status: sanitizarTexto(dados?.status || 'Aberta', 40) || 'Aberta',
    apartamento: validarInteiroPositivo(dados?.apartamento, 'Apartamento', false),
    bloco: sanitizarTextoOpcional(dados?.bloco, 30),
    registrado_por: sanitizarTexto(dados?.registrado_por || usuario_nome || 'Portaria', 150) || 'Portaria',
    descricao: validarTextoObrigatorio(dados?.descricao, 'Descrição da ocorrência', 2000),
    resolucao: sanitizarTextoOpcional(dados?.resolucao, 2000),
    data_ocorrencia: normalizarDataIso(dados?.data_ocorrencia, 'Data da ocorrência', false) || new Date().toISOString()
  }
}

ocorrencia.get('/ocorrencia', async (req, res) => {
  try {
    const lista = await OcorrenciaModel.findAll({
      order: [['id', 'DESC']],
      ...extrairPaginacao(req.query),
      raw: true
    })
    return res.status(200).json(lista)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao listar ocorrências.')
  }
})

ocorrencia.post('/ocorrencia', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const payload = extrairOcorrencia(req.body, req.usuario?.nome)
    const criado = await OcorrenciaModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(201).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao registrar ocorrência.')
  }
})

ocorrencia.put('/ocorrencia/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const existente = await OcorrenciaModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Ocorrência não encontrada.')
    }
    const payload = extrairOcorrencia(req.body, req.usuario?.nome)
    await OcorrenciaModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await OcorrenciaModel.findByPk(id, { raw: true })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao atualizar ocorrência.')
  }
})

ocorrencia.delete('/ocorrencia/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const removidos = await OcorrenciaModel.destroy({ where: { id } })
    if (!removidos) {
      throw new AppError(404, 'Ocorrência não encontrada.')
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao excluir ocorrência.')
  }
})

export default ocorrencia
