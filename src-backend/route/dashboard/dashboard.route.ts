import { Router } from 'express'
import { VisitanteModel } from '../../models/visitante/visitante-model'
import { MoradorModel } from '../../models/morador/morador-model'
import { PrestadorServicoModel } from '../../models/prestador-servico/prestador-servico-model'
import { UsuarioModel } from '../../models/usuario/usuario-model'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const dashboard = Router()

dashboard.get('/dashboard/resumo', autenticarMiddleware, async (_req, res) => {
  try {
    const [visitantes, moradores, prestadores, usuarios] = await Promise.all([
      VisitanteModel.findAll({ order: [['id', 'DESC']], raw: true }),
      MoradorModel.count(),
      PrestadorServicoModel.findAll({ order: [['id', 'DESC']], raw: true }),
      UsuarioModel.count()
    ])

    const visitantes_presentes = visitantes.filter((v: any) => !v.data_saida).length
    const prestadores_ativos = prestadores.filter((p: any) => !p.data_saida).length

    return res.status(200).json({
      total_visitantes: visitantes.length,
      visitantes_presentes,
      total_moradores: moradores,
      total_prestadores: prestadores.length,
      prestadores_ativos,
      total_usuarios: usuarios,
      ultimos_visitantes: visitantes.slice(0, 5),
      ultimos_prestadores: prestadores.slice(0, 5)
    })
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao carregar resumo do dashboard' })
  }
})

export default dashboard
