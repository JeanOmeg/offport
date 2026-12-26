import { VisitanteSchema } from '../../../schemas/visitante/visitante-schema'

export async function visitanteDeletarService (visitante_schema: VisitanteSchema, id: number): Promise<number> {
  return await visitante_schema.deletarVisitante(id)
}
