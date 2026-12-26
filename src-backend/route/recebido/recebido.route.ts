import { Router } from 'express'
import { RecebidoModel } from '../../models/recebido/recebido-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const recebido = Router()
recebido.use('/recebido', autenticarMiddleware)

function extrairRecebido (dados: any, usuario_nome: string) {
  return {
    destinatario: String(dados.destinatario || '').trim(),
    apartamento: Number(dados.apartamento),
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    descricao: String(dados.descricao || '').trim(),
    codigo_rastreio: dados.codigo_rastreio ? String(dados.codigo_rastreio).trim() : null,
    entregador: dados.entregador ? String(dados.entregador).trim() : null,
    recebido_por: String(dados.recebido_por || usuario_nome || 'Portaria').trim(),
    status: String(dados.status || 'Aguardando retirada').trim(),
    retirado_por: dados.retirado_por ? String(dados.retirado_por).trim() : null,
    data_recebimento: dados.data_recebimento ? String(dados.data_recebimento) : new Date().toISOString(),
    data_retirada: dados.data_retirada ? String(dados.data_retirada) : null,
    observacao: dados.observacao ? String(dados.observacao) : ''
  }
}

recebido.get('/recebido', async (_req, res) => {
  try {
    const lista = await RecebidoModel.findAll({ order: [['id', 'DESC']], raw: true })
    return res.status(200).json(lista)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao listar recebidos' })
  }
})

recebido.post('/recebido', async (req: any, res) => {
  try {
    const payload = extrairRecebido(req.body, req.usuario?.nome)
    if (!payload.destinatario || !payload.descricao || !Number.isFinite(payload.apartamento) || payload.apartamento <= 0) {
      return res.status(400).json({ erro: 'Preencha destinatário, apartamento e descrição' })
    }
    const criado = await RecebidoModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(200).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao registrar recebido' })
  }
})

recebido.put('/recebido/:id', async (req: any, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'ID inválido' })
    const payload = extrairRecebido(req.body, req.usuario?.nome)
    await RecebidoModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await RecebidoModel.findByPk(id, { raw: true })
    if (!atualizado) return res.status(404).json({ erro: 'Registro não encontrado' })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao atualizar recebido' })
  }
})

recebido.delete('/recebido/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const removidos = await RecebidoModel.destroy({ where: { id } })
    if (!removidos) return res.status(404).json({ erro: 'Registro não encontrado' })
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao excluir recebido' })
  }
})

export default recebido
