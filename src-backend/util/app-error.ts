import { NextFunction, Request, Response } from 'express'

export class AppError extends Error {
  statusCode: number

  constructor (statusCode: number, message: string) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
  }
}

export function tratarErroHttp (res: Response, error: any, mensagem_padrao = 'Erro interno no servidor.'): Response {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ erro: error.message })
  }

  if (error?.name === 'SequelizeUniqueConstraintError') {
    const campo = error?.errors?.[0]?.path
    const mapa: Record<string, string> = {
      login: 'Já existe um usuário com este login.',
      email: 'Já existe um cadastro com este e-mail.',
      telefone: 'Já existe um cadastro com este telefone.',
      vaga: 'Já existe uma vaga cadastrada com este número.'
    }
    return res.status(409).json({
      erro: (campo && mapa[campo]) || 'Já existe um registro com os dados informados.'
    })
  }

  if (error?.name === 'SequelizeValidationError') {
    return res.status(400).json({ erro: 'Dados inválidos para a operação solicitada.' })
  }

  if (error?.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({ erro: 'Referência inválida nos dados informados.' })
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[offPort API Error]', error)
  }

  return res.status(500).json({ erro: mensagem_padrao })
}

export function asyncHandler (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
