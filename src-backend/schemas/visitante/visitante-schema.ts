import { Op } from 'sequelize'
import { IVisitante } from '../../interfaces/visitante/visitante-interface'
import { IFiltroVisitante } from '../../interfaces/visitante/filtro-visitante-interface'
import { VisitanteModel } from '../../models/visitante/visitante-model'

function extrairCamposVisitante (dados: IVisitante) {
  return {
    nome: String(dados.nome || '').trim(),
    documento: String(dados.documento || '').trim(),
    morador: String(dados.morador || '').trim(),
    controlador: String(dados.controlador || '').trim(),
    contato: String(dados.contato || '').trim(),
    apartamento: dados.apartamento !== undefined && dados.apartamento !== null && String(dados.apartamento) !== ''
      ? Number(dados.apartamento)
      : null,
    bloco: dados.bloco ? String(dados.bloco).trim() : null,
    garagem: dados.garagem ? String(dados.garagem).trim() : 'Não',
    vaga: dados.garagem === 'Não' ? null : (dados.vaga ? String(dados.vaga).trim() : null),
    data_entrada: dados.data_entrada ? String(dados.data_entrada) : new Date().toISOString(),
    data_saida: dados.data_saida ? String(dados.data_saida) : null,
    observacao: dados.observacao ? String(dados.observacao) : ''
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
    const id = Number(dados_edicao.id)
    const payload = {
      ...extrairCamposVisitante(dados_edicao),
      data_edicao: new Date().toISOString()
    }

    await VisitanteModel.update(payload, {
      where: { id }
    })

    const atualizado = await VisitanteModel.findByPk(id, { raw: true })
    if (!atualizado) {
      throw new Error('Visitante não encontrado')
    }
    return atualizado as IVisitante
  }

  async listarTodos (): Promise<IVisitante[]> {
    return await VisitanteModel.findAll({
      order: [['id', 'DESC']],
      raw: true
    })
  }

  async filtrar (filtro: IFiltroVisitante): Promise<IVisitante[]> {
    const where: Record<string, any> = {}

    if (filtro.nome && String(filtro.nome).trim()) {
      where.nome = { [Op.like]: `%${String(filtro.nome).trim()}%` }
    }
    if (filtro.apartamento !== undefined && filtro.apartamento !== null && String(filtro.apartamento).trim() !== '') {
      where.apartamento = Number(filtro.apartamento)
    }
    if (filtro.bloco && String(filtro.bloco).trim()) {
      where.bloco = { [Op.like]: `%${String(filtro.bloco).trim()}%` }
    }
    if (filtro.contato && String(filtro.contato).trim()) {
      where.contato = { [Op.like]: `%${String(filtro.contato).trim()}%` }
    }
    if (filtro.data_entrada && String(filtro.data_entrada).trim()) {
      where.data_entrada = { [Op.gte]: String(filtro.data_entrada).trim() }
    }
    if (filtro.data_saida && String(filtro.data_saida).trim()) {
      where.data_saida = { [Op.lte]: String(filtro.data_saida).trim() }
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
