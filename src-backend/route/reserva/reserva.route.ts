import { Router } from 'express'
import { Op } from 'sequelize'
import { ReservaModel } from '../../models/reserva/reserva-model'
import { db } from '../../util/db'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'
import { AppError, tratarErroHttp } from '../../util/app-error'
import {
  extrairPaginacao,
  normalizarDataIso,
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarHorarioHHmm,
  validarIdPositivo,
  validarInteiroPositivo,
  validarTextoObrigatorio
} from '../../util/validacao-util'

const reserva = Router()
reserva.use('/reserva', autenticarMiddleware)

function extrairReserva (dados: any) {
  const horario_inicio = validarHorarioHHmm(dados?.horario_inicio || '09:00', 'Horário de início')
  const horario_fim = validarHorarioHHmm(dados?.horario_fim || '18:00', 'Horário de término')
  if (horario_fim <= horario_inicio) {
    throw new AppError(400, 'O horário de término deve ser posterior ao horário de início.')
  }

  return {
    area: validarTextoObrigatorio(dados?.area, 'Área comum', 120),
    morador: validarTextoObrigatorio(dados?.morador, 'Morador', 150),
    apartamento: validarInteiroPositivo(dados?.apartamento, 'Apartamento', true) as number,
    bloco: sanitizarTextoOpcional(dados?.bloco, 30),
    data_reserva: normalizarDataIso(dados?.data_reserva, 'Data da reserva', true) as string,
    horario_inicio,
    horario_fim,
    status: sanitizarTexto(dados?.status || 'Confirmada', 40) || 'Confirmada',
    observacao: sanitizarTexto(dados?.observacao, 1000)
  }
}

async function verificarConflitoReserva (
  payload: ReturnType<typeof extrairReserva>,
  transaction: any,
  ignorar_id?: number
) {
  if (payload.status === 'Cancelada') {
    return
  }
  const where: any = {
    area: payload.area,
    data_reserva: payload.data_reserva,
    status: { [Op.ne]: 'Cancelada' }
  }
  if (ignorar_id) {
    where.id = { [Op.ne]: ignorar_id }
  }
  const existentes = await ReservaModel.findAll({ where, raw: true, transaction })
  const conflito = existentes.find((r: any) => {
    const ini = String(r.horario_inicio || '00:00')
    const fim = String(r.horario_fim || '23:59')
    return payload.horario_inicio < fim && payload.horario_fim > ini
  })
  if (conflito) {
    throw new AppError(409, `Já existe uma reserva ativa para ${payload.area} nesta data e horário.`)
  }
}

reserva.get('/reserva', async (req, res) => {
  try {
    const lista = await ReservaModel.findAll({
      order: [['data_reserva', 'DESC'], ['id', 'DESC']],
      ...extrairPaginacao(req.query),
      raw: true
    })
    return res.status(200).json(lista)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao listar reservas.')
  }
})

reserva.post('/reserva', async (req, res) => {
  try {
    const payload = extrairReserva(req.body)
    const criado = await db.transaction(async (transaction: any) => {
      await verificarConflitoReserva(payload, transaction)
      const novo = await ReservaModel.create(
        { ...payload, data_criacao: new Date().toISOString() },
        { transaction }
      )
      return novo.get ? novo.get({ plain: true }) : novo
    })
    return res.status(201).json(criado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao criar reserva.')
  }
})

reserva.put('/reserva/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const payload = extrairReserva(req.body)
    const atualizado = await db.transaction(async (transaction: any) => {
      const existente = await ReservaModel.findByPk(id, { raw: true, transaction })
      if (!existente) {
        throw new AppError(404, 'Reserva não encontrada.')
      }
      await verificarConflitoReserva(payload, transaction, id)
      await ReservaModel.update(
        { ...payload, data_edicao: new Date().toISOString() },
        { where: { id }, transaction }
      )
      return await ReservaModel.findByPk(id, { raw: true, transaction })
    })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao atualizar reserva.')
  }
})

reserva.delete('/reserva/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const removidos = await ReservaModel.destroy({ where: { id } })
    if (!removidos) {
      throw new AppError(404, 'Reserva não encontrada.')
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao excluir reserva.')
  }
})

export default reserva
