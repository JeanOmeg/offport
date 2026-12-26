import { Router } from 'express'
import { Op } from 'sequelize'
import { ReservaModel } from '../../models/reserva/reserva-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const reserva = Router()
reserva.use('/reserva', autenticarMiddleware)

function extrairReserva (dados: any) {
  return {
    area: String(dados.area || '').trim(),
    morador: String(dados.morador || '').trim(),
    apartamento: Number(dados.apartamento),
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    data_reserva: String(dados.data_reserva || '').trim(),
    horario_inicio: String(dados.horario_inicio || '09:00').trim(),
    horario_fim: String(dados.horario_fim || '18:00').trim(),
    status: String(dados.status || 'Confirmada').trim(),
    observacao: dados.observacao ? String(dados.observacao) : ''
  }
}

reserva.get('/reserva', async (_req, res) => {
  try {
    const lista = await ReservaModel.findAll({ order: [['data_reserva', 'DESC'], ['id', 'DESC']], raw: true })
    return res.status(200).json(lista)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao listar reservas' })
  }
})

reserva.post('/reserva', async (req, res) => {
  try {
    const payload = extrairReserva(req.body)
    if (!payload.area || !payload.morador || !payload.data_reserva || !Number.isFinite(payload.apartamento) || payload.apartamento <= 0) {
      return res.status(400).json({ erro: 'Preencha área, morador, apartamento e data da reserva' })
    }
    if (payload.status !== 'Cancelada') {
      const conflito = await ReservaModel.findOne({
        where: {
          area: payload.area,
          data_reserva: payload.data_reserva,
          status: { [Op.ne]: 'Cancelada' }
        },
        raw: true
      })
      if (conflito) {
        return res.status(400).json({ erro: `Já existe uma reserva ativa para ${payload.area} nesta data` })
      }
    }
    const criado = await ReservaModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(200).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao criar reserva' })
  }
})

reserva.put('/reserva/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'ID inválido' })
    const payload = extrairReserva(req.body)
    await ReservaModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await ReservaModel.findByPk(id, { raw: true })
    if (!atualizado) return res.status(404).json({ erro: 'Reserva não encontrada' })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao atualizar reserva' })
  }
})

reserva.delete('/reserva/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const removidos = await ReservaModel.destroy({ where: { id } })
    if (!removidos) return res.status(404).json({ erro: 'Reserva não encontrada' })
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao excluir reserva' })
  }
})

export default reserva
