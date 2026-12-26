import { Router } from 'express'
import { OcorrenciaModel } from '../../models/ocorrencia/ocorrencia-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const ocorrencia = Router()
ocorrencia.use('/ocorrencia', autenticarMiddleware)

function extrairOcorrencia (dados: any, usuario_nome: string) {
  return {
    titulo: String(dados.titulo || '').trim(),
    categoria: String(dados.categoria || 'Outros').trim(),
    prioridade: String(dados.prioridade || 'Média').trim(),
    status: String(dados.status || 'Aberta').trim(),
    apartamento: dados.apartamento !== undefined && dados.apartamento !== null && String(dados.apartamento) !== ''
      ? Number(dados.apartamento)
      : null,
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    registrado_por: String(dados.registrado_por || usuario_nome || 'Portaria').trim(),
    descricao: String(dados.descricao || '').trim(),
    resolucao: dados.resolucao ? String(dados.resolucao).trim() : null,
    data_ocorrencia: dados.data_ocorrencia ? String(dados.data_ocorrencia) : new Date().toISOString()
  }
}

ocorrencia.get('/ocorrencia', async (_req, res) => {
  try {
    const lista = await OcorrenciaModel.findAll({ order: [['id', 'DESC']], raw: true })
    return res.status(200).json(lista)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao listar ocorrências' })
  }
})

ocorrencia.post('/ocorrencia', async (req: any, res) => {
  try {
    const payload = extrairOcorrencia(req.body, req.usuario?.nome)
    if (!payload.titulo || !payload.descricao) {
      return res.status(400).json({ erro: 'Informe título e descrição da ocorrência' })
    }
    const criado = await OcorrenciaModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(200).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao registrar ocorrência' })
  }
})

ocorrencia.put('/ocorrencia/:id', async (req: any, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'ID inválido' })
    const payload = extrairOcorrencia(req.body, req.usuario?.nome)
    await OcorrenciaModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await OcorrenciaModel.findByPk(id, { raw: true })
    if (!atualizado) return res.status(404).json({ erro: 'Ocorrência não encontrada' })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao atualizar ocorrência' })
  }
})

ocorrencia.delete('/ocorrencia/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const removidos = await OcorrenciaModel.destroy({ where: { id } })
    if (!removidos) return res.status(404).json({ erro: 'Ocorrência não encontrada' })
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao excluir ocorrência' })
  }
})

export default ocorrencia
