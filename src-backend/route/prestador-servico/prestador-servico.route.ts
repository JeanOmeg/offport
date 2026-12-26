import { Router } from 'express'
import { PrestadorServicoModel } from '../../models/prestador-servico/prestador-servico-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'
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

const prestador = Router()
prestador.use('/prestador-servico', autenticarMiddleware)

function extrairPrestador (dados: any) {
  const data_entrada = normalizarDataIso(dados?.data_entrada, 'Data de entrada', false) || new Date().toISOString()
  const data_saida = normalizarDataIso(dados?.data_saida, 'Data de saída', false)
  if (data_saida && Date.parse(data_saida) < Date.parse(data_entrada)) {
    throw new AppError(400, 'A data de saída não pode ser anterior à data de entrada.')
  }

  const garagem = sanitizarTexto(dados?.garagem || 'Não', 20) || 'Não'
  return {
    nome: validarTextoObrigatorio(dados?.nome, 'Nome do prestador', 150),
    documento: validarTextoObrigatorio(dados?.documento, 'Documento', 40),
    contato: validarTextoObrigatorio(dados?.contato, 'Contato', 30),
    apartamento: validarInteiroPositivo(dados?.apartamento, 'Apartamento', false),
    bloco: sanitizarTextoOpcional(dados?.bloco, 30),
    garagem,
    vaga: garagem === 'Não' ? null : sanitizarTextoOpcional(dados?.vaga, 30),
    servico: validarTextoObrigatorio(dados?.servico, 'Serviço', 150),
    empresa: sanitizarTextoOpcional(dados?.empresa, 150),
    data_entrada,
    data_saida,
    observacao: sanitizarTexto(dados?.observacao, 1000)
  }
}

prestador.get('/prestador-servico', async (req, res) => {
  try {
    const lista = await PrestadorServicoModel.findAll({
      order: [['id', 'DESC']],
      ...extrairPaginacao(req.query),
      raw: true
    })
    return res.status(200).json(lista)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao listar prestadores.')
  }
})

prestador.post('/prestador-servico', async (req, res) => {
  try {
    const payload = extrairPrestador(req.body)
    const criado = await PrestadorServicoModel.create({
      ...payload,
      data_criacao: new Date().toISOString()
    })
    return res.status(201).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao cadastrar prestador.')
  }
})

prestador.put('/prestador-servico/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const existente = await PrestadorServicoModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Prestador não encontrado.')
    }
    const payload = extrairPrestador(req.body)
    await PrestadorServicoModel.update(
      { ...payload, data_edicao: new Date().toISOString() },
      { where: { id } }
    )
    const atualizado = await PrestadorServicoModel.findByPk(id, { raw: true })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao editar prestador.')
  }
})

prestador.delete('/prestador-servico/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const removidos = await PrestadorServicoModel.destroy({ where: { id } })
    if (!removidos) {
      throw new AppError(404, 'Prestador não encontrado.')
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao excluir prestador.')
  }
})

export default prestador
