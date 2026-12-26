import { Request, Response } from 'express'
import { IVisitante } from '../../../interfaces/visitante/visitante-interface'
import { visitante_schema } from '../../../schemas/visitante/visitante-schema'
import { visitanteSalvarService } from '../service/visitante-salvar-service'
import { visitanteListarTodosService } from '../service/visitante-listar-todos-service'
import { visitanteDeletarService } from '../service/visitante-deletar-service'
import { visitanteFiltrarService } from '../service/visitante-filtrar-service'
import { AppError, tratarErroHttp } from '../../../util/app-error'
import { extrairPaginacao, validarIdPositivo } from '../../../util/validacao-util'

export const VisitanteController = {
  async visitanteListarTodos (req: Request, res: Response) {
    try {
      const lista_visitante = await visitanteListarTodosService(visitante_schema, extrairPaginacao(req.query))
      return res.status(200).json(lista_visitante)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao listar visitantes.')
    }
  },

  async visitanteFiltrar (req: Request, res: Response) {
    try {
      const filtro_parametro = req.query?.filtro
      let filtro: any = {}
      if (filtro_parametro) {
        try {
          filtro = typeof filtro_parametro === 'string' ? JSON.parse(filtro_parametro) : filtro_parametro
        } catch {
          throw new AppError(400, 'Parâmetro de filtro JSON inválido.')
        }
      } else if (req.query && Object.keys(req.query).length > 0) {
        filtro = req.query
      }

      const lista_filtrada = await visitanteFiltrarService(visitante_schema, filtro)
      return res.status(200).json(lista_filtrada)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao processar o filtro.')
    }
  },

  async visitanteDeletar (req: Request, res: Response) {
    try {
      const id_deletar = validarIdPositivo(req.params.id)
      const removidos = await visitanteDeletarService(visitante_schema, id_deletar)
      if (!removidos) {
        throw new AppError(404, 'Visitante não encontrado.')
      }
      return res.status(200).json({ ok: true, id: id_deletar })
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao deletar visitante.')
    }
  },

  async visitanteCadastrar (req: Request, res: Response) {
    try {
      const dados_criacao: IVisitante = req.body
      const editando = Boolean(dados_criacao?.id && Number(dados_criacao.id) > 0)
      const visitante_salvo = await visitanteSalvarService(visitante_schema, dados_criacao)
      return res.status(editando ? 200 : 201).json(visitante_salvo)
    } catch (error: any) {
      return tratarErroHttp(res, error, 'Erro ao salvar visitante.')
    }
  }
}
