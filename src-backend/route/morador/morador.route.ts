import { Router } from 'express'
import { MoradorModel } from '../../models/morador/morador-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const morador = Router()
morador.use('/morador', autenticarMiddleware)

function extrairMorador (dados: any) {
  return {
    nome: String(dados.nome || '').trim(),
    apartamento: Number(dados.apartamento),
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    telefone: dados.telefone ? String(dados.telefone).trim() : null,
    email: dados.email ? String(dados.email).trim() : null,
    garagem: dados.garagem ? String(dados.garagem).trim() : 'Não',
    vaga: dados.garagem === 'Não' ? null : (dados.vaga ? String(dados.vaga).trim() : null),
    observacao: dados.observacao ? String(dados.observacao) : ''
  }
}

morador.get('/morador', async (_req, res) => {
  try {
    const lista = await MoradorModel.findAll({ order: [['id', 'DESC']], raw: true })
    return res.status(200).json(lista)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao listar moradores' })
  }
})

morador.post('/morador', async (req, res) => {
  try {
    const payload = extrairMorador(req.body)
    if (!payload.nome || !Number.isFinite(payload.apartamento) || payload.apartamento <= 0) {
      return res.status(400).json({ erro: 'Informe nome e apartamento válidos' })
    }
    const criado = await MoradorModel.create({
      ...payload,
      data_criacao: new Date().toISOString()
    })
    return res.status(200).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao cadastrar morador' })
  }
})

morador.put('/morador/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const payload = extrairMorador(req.body)
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido' })
    }
    await MoradorModel.update(
      { ...payload, data_edicao: new Date().toISOString() },
      { where: { id } }
    )
    const atualizado = await MoradorModel.findByPk(id, { raw: true })
    if (!atualizado) {
      return res.status(404).json({ erro: 'Morador não encontrado' })
    }
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao editar morador' })
  }
})

morador.delete('/morador/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const removidos = await MoradorModel.destroy({ where: { id } })
    if (!removidos) {
      return res.status(404).json({ erro: 'Morador não encontrado' })
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao excluir morador' })
  }
})

export default morador
