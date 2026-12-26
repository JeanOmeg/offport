import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import http from 'http'
import * as dotenv from 'dotenv'
import routes from './route/index.routes'
import { fecharBanco, inicializarBanco } from './util/db'
import { tratarErroHttp } from './util/app-error'

dotenv.config()

const app_server = express()
app_server.disable('x-powered-by')

app_server.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  next()
})

const origens_permitidas = new Set([
  'http://localhost:9000',
  'http://127.0.0.1:9000',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'app://.',
  'null'
])

app_server.use(cors({
  origin: (origin, callback) => {
    if (!origin || origin.startsWith('file://') || origens_permitidas.has(origin)) {
      return callback(null, true)
    }
    const porta_quasar = process.env.PORT_QUASAR
    if (porta_quasar && (origin === `http://localhost:${porta_quasar}` || origin === `http://127.0.0.1:${porta_quasar}`)) {
      return callback(null, true)
    }
    return callback(new Error('Origem não permitida pelo CORS.'))
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app_server.use('/configuracao/restaurar', express.json({ limit: '20mb' }))
app_server.use(express.json({ limit: '1mb' }))
app_server.use(routes)

app_server.use((_req: Request, res: Response) => {
  res.status(404).json({ erro: 'Rota não encontrada.' })
})

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app_server.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' })
  }
  if (err?.message === 'Origem não permitida pelo CORS.') {
    return res.status(403).json({ erro: 'Origem não permitida.' })
  }
  return tratarErroHttp(res, err)
})

const porta = Number(process.env.PORTA_EXPRESS || process.env.PORTA) || 8080
const url = process.env.URL || process.env.URL_PORTA || 'http://localhost:'

let servidor_http: http.Server | null = null
let promessa_servidor: Promise<http.Server> | null = null

export function iniciarServidor (): Promise<http.Server> {
  if (servidor_http && servidor_http.listening) {
    return Promise.resolve(servidor_http)
  }
  if (promessa_servidor) {
    return promessa_servidor
  }

  promessa_servidor = inicializarBanco().then(() => {
    return new Promise<http.Server>((resolve, reject) => {
      const server = app_server.listen(porta, '127.0.0.1', () => {
        servidor_http = server
        console.log(`Servidor rodando em ${url}${porta}`)
        resolve(server)
      })
      server.on('error', (error) => {
        promessa_servidor = null
        reject(error)
      })
    })
  }).catch((error) => {
    promessa_servidor = null
    throw error
  })

  return promessa_servidor
}

export async function fecharServidor (): Promise<void> {
  if (servidor_http) {
    const server = servidor_http
    servidor_http = null
    promessa_servidor = null
    await new Promise<void>((resolve) => {
      server.close(() => resolve())
    })
  }
  await fecharBanco()
}

if (process.env.NODE_ENV !== 'test' && process.env.OFFPORT_MANUAL_START !== 'true') {
  iniciarServidor().catch((error) => {
    console.error('Erro ao iniciar servidor Express:', error)
  })
}

export default app_server
