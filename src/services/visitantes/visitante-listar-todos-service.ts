import { api } from 'boot/axios'
import { IVisitante } from 'app/src-backend/interfaces/visitante/visitante-interface'

export default async function visitanteListarTodosService (): Promise<IVisitante[]> {
  return (await api.get('visitante/')).data as IVisitante[]
}
