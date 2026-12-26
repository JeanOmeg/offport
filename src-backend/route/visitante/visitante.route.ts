import { VisitanteController } from '../../domain/visitante/controller/visitante-controller'
import { Router } from 'express'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'

const visitante = Router()
const rota = 'visitante'

visitante.use(`/${rota}`, autenticarMiddleware)

visitante.delete(`/${rota}/deletar/:id`, async (req, res) => { await VisitanteController.visitanteDeletar(req, res) })
visitante.get(`/${rota}`, async (req, res) => { await VisitanteController.visitanteListarTodos(req, res) })
visitante.get(`/${rota}/filtro`, async (req, res) => { await VisitanteController.visitanteFiltrar(req, res) })
visitante.post(`/${rota}/cadastro`, async (req, res) => { await VisitanteController.visitanteCadastrar(req, res) })

export default visitante
