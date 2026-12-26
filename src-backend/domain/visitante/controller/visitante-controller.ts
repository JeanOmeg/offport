import { IVisitante } from '../../../interfaces/visitante/visitante-interface'
import { visitante_schema } from '../../../schemas/visitante/visitante-schema'
import { visitanteSalvarService } from '../service/visitante-salvar-service'
import { visitanteListarTodosService } from '../service/visitante-listar-todos-service'
import { visitanteDeletarService } from '../service/visitante-deletar-service'
import { visitanteFiltrarService } from '../service/visitante-filtrar-service'

export const VisitanteController = {
  async visitanteListarTodos (_req: any, res: any) {
    try {
      const lista_visitante = await visitanteListarTodosService(visitante_schema)
      return res.status(200).json(lista_visitante)
    } catch (error: any) {
      return res.status(500).json({ erro: error?.message || 'Erro ao listar visitantes' })
    }
  },

  async visitanteFiltrar (req: any, res: any) {
    try {
      const filtro_parametro = req.query?.filtro
      let filtro: any = {}
      if (filtro_parametro) {
        filtro = typeof filtro_parametro === 'string' ? JSON.parse(filtro_parametro) : filtro_parametro
      } else if (req.query && Object.keys(req.query).length > 0) {
        filtro = req.query
      }

      const lista_filtrada = await visitanteFiltrarService(visitante_schema, filtro)
      return res.status(200).json(lista_filtrada)
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao processar o filtro' })
    }
  },

  async visitanteDeletar (req: any, res: any) {
    try {
      const id_deletar = Number(req.params.id)
      if (!Number.isInteger(id_deletar) || id_deletar <= 0) {
        return res.status(400).json({ erro: 'ID inválido' })
      }
      const removidos = await visitanteDeletarService(visitante_schema, id_deletar)
      if (!removidos) {
        return res.status(404).json({ erro: 'Visitante não encontrado' })
      }
      return res.status(200).json({ ok: true, id: id_deletar })
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao deletar visitante' })
    }
  },

  async visitanteCadastrar (req: any, res: any) {
    try {
      const dados_criacao: IVisitante = req.body
      const visitante_salvo = await visitanteSalvarService(visitante_schema, dados_criacao)
      return res.status(200).json(visitante_salvo)
    } catch (error: any) {
      return res.status(400).json({ erro: error?.message || 'Erro ao salvar visitante' })
    }
  }
}
