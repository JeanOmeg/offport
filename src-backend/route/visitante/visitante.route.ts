import { Router } from 'express'
import { VisitanteController } from '../../domain/visitante/controller/visitante-controller'
import { autenticarMiddleware } from '../../middlewares/auth-middleware'
import { asyncHandler } from '../../util/app-error'

const visitante = Router()
const rota = 'visitante'

visitante.use(`/${rota}`, autenticarMiddleware)

visitante.delete(`/${rota}/deletar/:id`, asyncHandler(VisitanteController.visitanteDeletar))
visitante.get(`/${rota}`, asyncHandler(VisitanteController.visitanteListarTodos))
visitante.get(`/${rota}/filtro`, asyncHandler(VisitanteController.visitanteFiltrar))
visitante.post(`/${rota}/cadastro`, asyncHandler(VisitanteController.visitanteCadastrar))

export default visitante
