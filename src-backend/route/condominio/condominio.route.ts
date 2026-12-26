import { Router } from 'express'
import { CondominioModel } from '../../models/condominio/condominio-model'
import { autenticarMiddleware, autorizarPerfisMiddleware } from '../../middlewares/auth-middleware'

const condominio = Router()

condominio.get('/condominio', autenticarMiddleware, async (_req, res) => {
  try {
    const registro = await CondominioModel.findOne({ raw: true })
    return res.status(200).json(registro || null)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao carregar condomínio' })
  }
})

condominio.put('/condominio/:id', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido' })
    }
    const campos_permitidos = [
      'nome', 'endereco', 'bairro', 'cidade', 'estado', 'tipo',
      'qtd_apartamento', 'qtd_bloco', 'garagem', 'qtd_vaga',
      'sindico', 'telefone_sindico', 'email_sindico',
      'telefone_condominio', 'email_condominio',
      'administradora', 'telefone_administradora', 'email_administradora',
      'seguranca', 'telefone_seguranca', 'email_seguranca',
      'servicos_gerais', 'telefone_servicos_gerais', 'email_servicos_gerais',
      'observacao'
    ]
    const payload: Record<string, any> = { data_edicao: new Date().toISOString() }
    for (const campo of campos_permitidos) {
      if (req.body[campo] !== undefined) {
        payload[campo] = req.body[campo]
      }
    }

    await CondominioModel.update(payload, { where: { id } })
    const atualizado = await CondominioModel.findByPk(id, { raw: true })
    if (!atualizado) {
      return res.status(404).json({ erro: 'Condomínio não encontrado' })
    }
    return res.status(200).json(atualizado)
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao atualizar condomínio' })
  }
})

export default condominio
