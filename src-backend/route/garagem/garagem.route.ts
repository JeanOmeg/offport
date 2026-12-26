import { Router } from 'express'
import { GaragemModel } from '../../models/garagem/garagem-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'
import { AppError, tratarErroHttp } from '../../util/app-error'
import {
  extrairPaginacao,
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarIdPositivo,
  validarInteiroPositivo,
  validarPlacaOpcional,
  validarTextoObrigatorio
} from '../../util/validacao-util'

const garagem = Router()
garagem.use('/garagem', autenticarMiddleware)

function extrairGaragem (dados: any) {
  return {
    vaga: validarTextoObrigatorio(dados?.vaga, 'Identificação da vaga', 40),
    bloco: sanitizarTextoOpcional(dados?.bloco, 30),
    apartamento: validarInteiroPositivo(dados?.apartamento, 'Apartamento', false),
    morador: sanitizarTextoOpcional(dados?.morador, 150),
    veiculo: sanitizarTextoOpcional(dados?.veiculo, 120),
    placa: validarPlacaOpcional(dados?.placa),
    tipo: sanitizarTexto(dados?.tipo || 'Morador', 40) || 'Morador',
    status: sanitizarTexto(dados?.status || 'Livre', 40) || 'Livre',
    observacao: sanitizarTexto(dados?.observacao, 1000)
  }
}

garagem.get('/garagem', async (req, res) => {
  try {
    const lista = await GaragemModel.findAll({
      order: [['vaga', 'ASC']],
      ...extrairPaginacao(req.query),
      raw: true
    })
    return res.status(200).json(lista)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao listar vagas.')
  }
})

garagem.post('/garagem', async (req, res) => {
  try {
    const payload = extrairGaragem(req.body)
    const criado = await GaragemModel.create({ ...payload, data_criacao: new Date().toISOString() })
    return res.status(201).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao cadastrar vaga.')
  }
})

garagem.put('/garagem/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const existente = await GaragemModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Vaga não encontrada.')
    }
    const payload = extrairGaragem(req.body)
    await GaragemModel.update({ ...payload, data_edicao: new Date().toISOString() }, { where: { id } })
    const atualizado = await GaragemModel.findByPk(id, { raw: true })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao atualizar vaga.')
  }
})

garagem.delete('/garagem/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const removidos = await GaragemModel.destroy({ where: { id } })
    if (!removidos) {
      throw new AppError(404, 'Vaga não encontrada.')
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao excluir vaga.')
  }
})

export default garagem
