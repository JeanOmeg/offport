import { Op } from 'sequelize'
import { IVisitante } from '../../interfaces/visitante/visitante-interface'
import { IFiltroVisitante } from '../../interfaces/visitante/filtro-visitante-interface'
import { VisitanteModel } from '../../models/visitante/visitante-model'
import { AppError } from '../../util/app-error'
import {
  normalizarDataIso,
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarIdPositivo,
  validarInteiroPositivo
} from '../../util/validacao-util'

function extrairCamposVisitante (dados: IVisitante) {
  const data_entrada = normalizarDataIso(dados.data_entrada, 'Data de entrada', false) || new Date().toISOString()
  const data_saida = normalizarDataIso(dados.data_saida, 'Data de saída', false)
  if (data_saida && Date.parse(data_saida) < Date.parse(data_entrada)) {
    throw new AppError(400, 'A data de saída não pode ser anterior à data de entrada.')
  }

  const garagem = sanitizarTexto(dados.garagem || 'Não', 20) || 'Não'
  return {
    nome: sanitizarTexto(dados.nome, 150),
    documento: sanitizarTexto(dados.documento, 40),
    morador: sanitizarTexto(dados.morador, 150),
    controlador: sanitizarTexto(dados.controlador, 150),
    contato: sanitizarTexto(dados.contato, 30),
    apartamento: validarInteiroPositivo(dados.apartamento, 'Apartamento', false),
    bloco: sanitizarTextoOpcional(dados.bloco, 30),
    garagem,
    vaga: garagem === 'Não' ? null : sanitizarTextoOpcional(dados.vaga, 30),
    data_entrada,
    data_saida,
    observacao: sanitizarTexto(dados.observacao, 1000)
  }
}

export class VisitanteSchema {
  schema () {
    return VisitanteModel
  }

  async salvarVisitante (dados_criacao: IVisitante): Promise<IVisitante> {
    const payload = {
      ...extrairCamposVisitante(dados_criacao),
      data_criacao: new Date().toISOString()
    }
    const criado = await VisitanteModel.create(payload)
    return criado.get ? criado.get({ plain: true }) : criado
  }

  async editarVisitante (dados_edicao: IVisitante): Promise<IVisitante> {
    const id = validarIdPositivo(dados_edicao.id)
    const existente = await VisitanteModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Visitante não encontrado.')
    }

    const payload = {
      ...extrairCamposVisitante(dados_edicao),
      data_edicao: new Date().toISOString()
    }

    await VisitanteModel.update(payload, { where: { id } })
    const atualizado = await VisitanteModel.findByPk(id, { raw: true })
    return atualizado as IVisitante
  }

  async listarTodos (paginacao?: { limit?: number; offset?: number }): Promise<IVisitante[]> {
    return await VisitanteModel.findAll({
      order: [['id', 'DESC']],
      ...(paginacao || {}),
      raw: true
    })
  }

  async filtrar (filtro: IFiltroVisitante): Promise<IVisitante[]> {
    const where: Record<string, any> = {}

    if (filtro.nome && String(filtro.nome).trim()) {
      where.nome = { [Op.like]: `%${String(filtro.nome).trim()}%` }
    }
    if (filtro.apartamento !== undefined && filtro.apartamento !== null && String(filtro.apartamento).trim() !== '') {
      where.apartamento = validarInteiroPositivo(filtro.apartamento, 'Apartamento', false)
    }
    if (filtro.bloco && String(filtro.bloco).trim()) {
      where.bloco = { [Op.like]: `%${String(filtro.bloco).trim()}%` }
    }
    if (filtro.contato && String(filtro.contato).trim()) {
      where.contato = { [Op.like]: `%${String(filtro.contato).trim()}%` }
    }
    if (filtro.data_entrada && String(filtro.data_entrada).trim()) {
      where.data_entrada = { [Op.gte]: normalizarDataIso(filtro.data_entrada, 'Data de entrada', false) }
    }
    if (filtro.data_saida && String(filtro.data_saida).trim()) {
      where.data_saida = { [Op.lte]: normalizarDataIso(filtro.data_saida, 'Data de saída', false) }
    }

    return await VisitanteModel.findAll({
      where,
      order: [['id', 'DESC']],
      raw: true
    })
  }

  async deletarVisitante (id: number): Promise<number> {
    return await VisitanteModel.destroy({
      where: { id: Number(id) }
    })
  }
}

export const visitante_schema = new VisitanteSchema()
