import { api } from 'boot/axios'
import { IFiltroVisitante } from 'app/src-backend/interfaces/visitante/filtro-visitante-interface'

export default async function visitanteFiltrarService (filtro: IFiltroVisitante) {
  return (await api.get('visitante/filtro', { params: { filtro: JSON.stringify(filtro) } })).data
}
