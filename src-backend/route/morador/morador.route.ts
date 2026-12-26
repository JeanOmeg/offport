import { Router } from 'express'
import { Op } from 'sequelize'
import { MoradorModel } from '../../models/morador/morador-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'
import { AppError, tratarErroHttp } from '../../util/app-error'
import {
  extrairPaginacao,
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarEmail,
  validarIdPositivo,
  validarInteiroPositivo,
  validarTextoObrigatorio
} from '../../util/validacao-util'

const morador = Router()
morador.use('/morador', autenticarMiddleware)

function extrairMorador (dados: any) {
  const garagem = sanitizarTexto(dados?.garagem || 'Não', 20) || 'Não'
  return {
    nome: validarTextoObrigatorio(dados?.nome, 'Nome do morador', 150),
    apartamento: validarInteiroPositivo(dados?.apartamento, 'Apartamento', true) as number,
    bloco: sanitizarTextoOpcional(dados?.bloco, 30),
    telefone: sanitizarTextoOpcional(dados?.telefone, 30),
    email: validarEmail(dados?.email, false, 'E-mail'),
    garagem,
    vaga: garagem === 'Não' ? null : sanitizarTextoOpcional(dados?.vaga, 30),
    observacao: sanitizarTexto(dados?.observacao, 1000)
  }
}

async function verificarEmailDuplicado (email: string | null, ignorar_id?: number) {
  if (!email) {
    return
  }
  const where: any = { email }
  if (ignorar_id) {
    where.id = { [Op.ne]: ignorar_id }
  }
  const existente = await MoradorModel.findOne({ where, raw: true })
  if (existente) {
    throw new AppError(409, 'Já existe um morador cadastrado com este e-mail.')
  }
}

morador.get('/morador', async (req, res) => {
  try {
    const lista = await MoradorModel.findAll({
      order: [['id', 'DESC']],
      ...extrairPaginacao(req.query),
      raw: true
    })
    return res.status(200).json(lista)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao listar moradores.')
  }
})

morador.post('/morador', async (req, res) => {
  try {
    const payload = extrairMorador(req.body)
    await verificarEmailDuplicado(payload.email)
    const criado = await MoradorModel.create({
      ...payload,
      data_criacao: new Date().toISOString()
    })
    return res.status(201).json(criado.get ? criado.get({ plain: true }) : criado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao cadastrar morador.')
  }
})

morador.put('/morador/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const existente = await MoradorModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Morador não encontrado.')
    }
    const payload = extrairMorador(req.body)
    await verificarEmailDuplicado(payload.email, id)
    await MoradorModel.update(
      { ...payload, data_edicao: new Date().toISOString() },
      { where: { id } }
    )
    const atualizado = await MoradorModel.findByPk(id, { raw: true })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao editar morador.')
  }
})

morador.delete('/morador/:id', async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const removidos = await MoradorModel.destroy({ where: { id } })
    if (!removidos) {
      throw new AppError(404, 'Morador não encontrado.')
    }
    return res.status(200).json({ ok: true, id })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao excluir morador.')
  }
})

export default morador
