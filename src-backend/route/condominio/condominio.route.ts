import { Router } from 'express'
import { CondominioModel } from '../../models/condominio/condominio-model'
import { autenticarMiddleware, autorizarPerfisMiddleware } from '../../middlewares/auth-middleware'
import { AppError, tratarErroHttp } from '../../util/app-error'
import {
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarEmail,
  validarIdPositivo,
  validarInteiroPositivo,
  validarTextoObrigatorio
} from '../../util/validacao-util'

const condominio = Router()

condominio.get('/condominio', autenticarMiddleware, async (_req, res) => {
  try {
    const registro = await CondominioModel.findOne({ raw: true })
    return res.status(200).json(registro || null)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao carregar condomínio.')
  }
})

condominio.put('/condominio/:id', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  try {
    const id = validarIdPositivo(req.params.id)
    const existente = await CondominioModel.findByPk(id, { raw: true })
    if (!existente) {
      throw new AppError(404, 'Condomínio não encontrado.')
    }

    const payload: Record<string, any> = {
      nome: req.body.nome !== undefined ? validarTextoObrigatorio(req.body.nome, 'Nome do condomínio', 200) : existente.nome,
      endereco: req.body.endereco !== undefined ? validarTextoObrigatorio(req.body.endereco, 'Endereço', 250) : existente.endereco,
      bairro: req.body.bairro !== undefined ? validarTextoObrigatorio(req.body.bairro, 'Bairro', 150) : existente.bairro,
      cidade: req.body.cidade !== undefined ? validarTextoObrigatorio(req.body.cidade, 'Cidade', 150) : existente.cidade,
      estado: req.body.estado !== undefined ? validarTextoObrigatorio(req.body.estado, 'Estado', 50) : existente.estado,
      tipo: req.body.tipo !== undefined ? validarTextoObrigatorio(req.body.tipo, 'Tipo', 80) : existente.tipo,
      qtd_apartamento: req.body.qtd_apartamento !== undefined
        ? validarInteiroPositivo(req.body.qtd_apartamento, 'Quantidade de apartamentos', true)
        : existente.qtd_apartamento,
      qtd_bloco: req.body.qtd_bloco !== undefined
        ? validarInteiroPositivo(req.body.qtd_bloco, 'Quantidade de blocos', true)
        : existente.qtd_bloco,
      garagem: req.body.garagem !== undefined ? sanitizarTextoOpcional(req.body.garagem, 20) : existente.garagem,
      qtd_vaga: req.body.qtd_vaga !== undefined
        ? validarInteiroPositivo(req.body.qtd_vaga, 'Quantidade de vagas', false)
        : existente.qtd_vaga,
      sindico: req.body.sindico !== undefined ? sanitizarTextoOpcional(req.body.sindico, 150) : existente.sindico,
      telefone_sindico: req.body.telefone_sindico !== undefined ? sanitizarTextoOpcional(req.body.telefone_sindico, 30) : existente.telefone_sindico,
      email_sindico: req.body.email_sindico !== undefined ? validarEmail(req.body.email_sindico, false, 'E-mail do síndico') : existente.email_sindico,
      telefone_condominio: req.body.telefone_condominio !== undefined
        ? validarTextoObrigatorio(req.body.telefone_condominio, 'Telefone do condomínio', 30)
        : existente.telefone_condominio,
      email_condominio: req.body.email_condominio !== undefined
        ? validarEmail(req.body.email_condominio, true, 'E-mail do condomínio')
        : existente.email_condominio,
      administradora: req.body.administradora !== undefined ? sanitizarTextoOpcional(req.body.administradora, 150) : existente.administradora,
      telefone_administradora: req.body.telefone_administradora !== undefined ? sanitizarTextoOpcional(req.body.telefone_administradora, 30) : existente.telefone_administradora,
      email_administradora: req.body.email_administradora !== undefined ? validarEmail(req.body.email_administradora, false, 'E-mail da administradora') : existente.email_administradora,
      seguranca: req.body.seguranca !== undefined ? sanitizarTextoOpcional(req.body.seguranca, 150) : existente.seguranca,
      telefone_seguranca: req.body.telefone_seguranca !== undefined ? sanitizarTextoOpcional(req.body.telefone_seguranca, 30) : existente.telefone_seguranca,
      email_seguranca: req.body.email_seguranca !== undefined ? validarEmail(req.body.email_seguranca, false, 'E-mail da segurança') : existente.email_seguranca,
      servicos_gerais: req.body.servicos_gerais !== undefined ? sanitizarTextoOpcional(req.body.servicos_gerais, 150) : existente.servicos_gerais,
      telefone_servicos_gerais: req.body.telefone_servicos_gerais !== undefined ? sanitizarTextoOpcional(req.body.telefone_servicos_gerais, 30) : existente.telefone_servicos_gerais,
      email_servicos_gerais: req.body.email_servicos_gerais !== undefined ? validarEmail(req.body.email_servicos_gerais, false, 'E-mail de serviços gerais') : existente.email_servicos_gerais,
      observacao: req.body.observacao !== undefined ? sanitizarTexto(req.body.observacao, 1000) : existente.observacao,
      data_edicao: new Date().toISOString()
    }

    await CondominioModel.update(payload, { where: { id } })
    const atualizado = await CondominioModel.findByPk(id, { raw: true })
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao atualizar condomínio.')
  }
})

export default condominio
