import { Router } from 'express'
import { PrestadorServicoModel } from '../../models/prestador-servico/prestador-servico-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const prestador = Router()
prestador.use('/prestador-servico', autenticarMiddleware)

function extrairPrestador (dados: any) {
  return {
    nome: String(dados.nome || '').trim(),
    documento: String(dados.documento || '').trim(),
    contato: String(dados.contato || '').trim(),
    apartamento: dados.apartamento !== undefined && dados.apartamento !== null && String(dados.apartamento) !== ''
      ? Number(dados.apartamento)
      : null,
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    garagem: dados.garagem ? String(dados.garagem).trim() : 'Não',
    vaga: dados.garagem === 'Não' ? null : (dados.vaga ? String(dados.vaga).trim() : null),
    servico: String(dados.servico || '').trim(),
    empresa: dados.empresa ? String(dados.empresa).trim() : null,
    data_entrada: dados.data_entrada ? String(dados.data_entrada) : new Date().toISOString(),
    data_saida: dados.data_saida ? String(dados.data_saida) : null,
    observacao: dados.observacao ? String(dados.observacao) : ''
  }
}

prestador.get('/prestador-servico', async (_req, res) => {
  try {
    const lista = await PrestadorServicoModel.findAll({ order: [['id', 'DESC']], raw: true })
    return res.status(200).json(lista)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao listar prestadores' })
  }
})

prestador.post('/prestador-servico', async (req, res) => {
  try {
    const payload = extrairPrestador(req.body)
    if (!payload.nome || !payload.documento || !payload.contato || !payload.servico) {
      return res.status(400).json({ erro: 'Preencha nome, documento, contato e serviço' })
    }
    const criado = await PrestadorServicoModel.create({
      ...payload,
      data_criacao: new Date().toISOString()
    })
    return res.status(200).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao cadastrar prestador' })
  }
})

prestador.put('/prestador-servico/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido' })
    }
    const payload = extrairPrestador(req.body)
    await PrestadorServicoModel.update(
      { ...payload, data_edicao: new Date().toISOString() },
      { where: { id } }
    )
    const atualizado = await PrestadorServicoModel.findByPk(id, { raw: true })
    if (!atualizado) {
      return res.status(404).json({ erro: 'Prestador não encontrado' })
    }
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao editar prestador' })
  }
})

prestador.delete('/prestador-servico/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const removidos = await PrestadorServicoModel.destroy({ where: { id } })
    if (!removidos) {
      return res.status(404).json({ erro: 'Prestador não encontrado' })
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao excluir prestador' })
  }
})

export default prestador
