import express from 'express'
import cors from 'cors'
import http from 'http'
import * as dotenv from 'dotenv'
import routes from './route/index.routes'

dotenv.config()

const app_server = express()
app_server.use(cors())
app_server.use(express.json({ limit: '20mb' }))
app_server.use(routes)

const porta = Number(process.env.PORTA_EXPRESS || process.env.PORTA) || 8080
const url = process.env.URL || process.env.URL_PORTA || 'http://localhost:'

let servidor_http: http.Server | null = null

export function iniciarServidor (): Promise<http.Server> {
  if (servidor_http && servidor_http.listening) {
    return Promise.resolve(servidor_http)
  }

  return new Promise((resolve, reject) => {
    servidor_http = app_server.listen(porta, '127.0.0.1', () => {
      console.log(`Servidor rodando em ${url}${porta}`)
      resolve(servidor_http as http.Server)
    })
    servidor_http.on('error', reject)
  })
}

if (process.env.NODE_ENV !== 'test') {
  iniciarServidor().catch((error) => {
    console.error('Erro ao iniciar servidor Express:', error)
  })
}

export default app_server
