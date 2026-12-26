import { Router } from 'express'
import login from './login/login.route'
import usuario from './usuario/usuario.route'
import visitante from './visitante/visitante.route'
import morador from './morador/morador.route'
import prestador from './prestador-servico/prestador-servico.route'
import condominio from './condominio/condominio.route'
import dashboard from './dashboard/dashboard.route'
import recebido from './recebido/recebido.route'
import reserva from './reserva/reserva.route'
import garagem from './garagem/garagem.route'
import ocorrencia from './ocorrencia/ocorrencia.route'
import configuracao from './configuracao/configuracao.route'

const routes = Router()

routes.get('/', (_req, res) => { res.json({ status: 'ok', app: 'offPort' }) })

routes.use(login)
routes.use(usuario)
routes.use(visitante)
routes.use(morador)
routes.use(prestador)
routes.use(condominio)
routes.use(dashboard)
routes.use(recebido)
routes.use(reserva)
routes.use(garagem)
routes.use(ocorrencia)
routes.use(configuracao)

export default routes
