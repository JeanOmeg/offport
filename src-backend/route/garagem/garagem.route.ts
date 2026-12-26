import { Router } from 'express'
import { GaragemModel } from '../../models/garagem/garagem-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const garagem = Router()
garagem.use('/garagem', autenticarMiddleware)

function extrairGaragem (dados: any) {
  return {
    vaga: String(dados.vaga || '').trim(),
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    apartamento: dados.apartamento !== undefined && dados.apartamento !== null && String(dados.apartamento) !== ''
      ? Number(dados.apartamento)
      : null,
    morador: dados.morador ? String(dados.morador).trim() : null,
    veiculo: dados.veiculo ? String(dados.veiculo).trim() : null,
    placa: dados.placa ? String(dados.placa).trim().toUpperCase() : null,
    tipo: String(dados.tipo || 'Morador').trim(),
    status: String(dados.status || 'Livre').trim(),
    observacao: dados.observacao ? String(dados.observacao) : ''
  }
}

garagem.get('/garagem', async (_req, res) => {
  try {
    const lista = await GaragemModel.findAll({ order: [['vaga', 'ASC']], raw: true })
    return res.status(200).json(lista)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao listar vagas' })
  }
})

garagem.post('/garagem', async (req, res) => {
  try {
    const payload = extrairGaragem(req.body)
    if (!payload.vaga) return res.status(400).json({ erro: 'Informe o número/identificação da vaga' })
    const criado = await GaragemModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(200).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao cadastrar vaga' })
  }
})

garagem.put('/garagem/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'ID inválido' })
    const payload = extrairGaragem(req.body)
    await GaragemModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await GaragemModel.findByPk(id, { raw: true })
    if (!atualizado) return res.status(404).json({ erro: 'Vaga não encontrada' })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao atualizar vaga' })
  }
})

garagem.delete('/garagem/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const removidos = await GaragemModel.destroy({ where: { id } })
    if (!removidos) return res.status(404).json({ erro: 'Vaga não encontrada' })
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao excluir vaga' })
  }
})

export default garagem
