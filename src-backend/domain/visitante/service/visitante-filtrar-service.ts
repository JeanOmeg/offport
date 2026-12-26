import { IFiltroVisitante } from '../../../interfaces/visitante/filtro-visitante-interface'
import { IVisitante } from '../../../interfaces/visitante/visitante-interface'
import { VisitanteSchema } from '../../../schemas/visitante/visitante-schema'

export async function visitanteFiltrarService (visitante_schema: VisitanteSchema, filtro: IFiltroVisitante): Promise<IVisitante[]> {
  if (!filtro || Object.keys(filtro).length === 0) {
    return await visitante_schema.listarTodos()
  }

  const tem_valor = Object.values(filtro).some((v) => v !== undefined && v !== null && String(v).trim() !== '')
  if (!tem_valor) {
    return await visitante_schema.listarTodos()
  }

  return await visitante_schema.filtrar(filtro)
}
