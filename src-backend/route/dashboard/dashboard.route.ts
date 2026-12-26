import { Router } from 'express'
import { VisitanteModel } from '../../models/visitante/visitante-model'
import { MoradorModel } from '../../models/morador/morador-model'
import { PrestadorServicoModel } from '../../models/prestador-servico/prestador-servico-model'
import { UsuarioModel } from '../../models/usuario/usuario-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'
import { tratarErroHttp } from '../../util/app-error'

const dashboard = Router()

dashboard.get('/dashboard/resumo', autenticarMiddleware, async (_req, res) => {
  try {
    const [
      total_visitantes,
      visitantes_presentes,
      total_moradores,
      total_prestadores,
      prestadores_ativos,
      total_usuarios,
      ultimos_visitantes,
      ultimos_prestadores
    ] = await Promise.all([
      VisitanteModel.count(),
      VisitanteModel.count({ where: { data_saida: null } }),
      MoradorModel.count(),
      PrestadorServicoModel.count(),
      PrestadorServicoModel.count({ where: { data_saida: null } }),
      UsuarioModel.count(),
      VisitanteModel.findAll({ order: [['id', 'DESC']], limit: 5, raw: true }),
      PrestadorServicoModel.findAll({ order: [['id', 'DESC']], limit: 5, raw: true })
    ])

    return res.status(200).json({
      total_visitantes,
      visitantes_presentes,
      total_moradores,
      total_prestadores,
      prestadores_ativos,
      total_usuarios,
      ultimos_visitantes,
      ultimos_prestadores
    })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao carregar resumo do dashboard.')
  }
})

export default dashboard
