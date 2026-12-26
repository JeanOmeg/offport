import { api } from 'boot/axios'
import { IMorador } from 'app/src-backend/interfaces/morador/morador-interface'
import { IPrestadorServico } from 'app/src-backend/interfaces/prestador-servico/prestador-servico-interface'
import { ICondominio } from 'app/src-backend/interfaces/condominio/condominio-interface'
import { IVisitante } from 'app/src-backend/interfaces/visitante/visitante-interface'

export interface IDashboardResumo {
  total_visitantes: number
  visitantes_presentes: number
  total_moradores: number
  total_prestadores: number
  prestadores_ativos: number
  total_usuarios: number
  ultimos_visitantes: IVisitante[]
  ultimos_prestadores: IPrestadorServico[]
}

export async function carregarDashboardService (): Promise<IDashboardResumo> {
  const { data } = await api.get('dashboard/resumo')
  return data
}

export async function listarMoradoresService (): Promise<IMorador[]> {
  const { data } = await api.get('morador')
  return data
}

export async function salvarMoradorService (morador: IMorador): Promise<IMorador> {
  if (morador.id && morador.id > 0) {
    const { data } = await api.put(`morador/${morador.id}`, morador)
    return data
  }
  const { data } = await api.post('morador', morador)
  return data
}

export async function deletarMoradorService (id: number): Promise<void> {
  await api.delete(`morador/${id}`)
}

export async function listarPrestadoresService (): Promise<IPrestadorServico[]> {
  const { data } = await api.get('prestador-servico')
  return data
}

export async function salvarPrestadorService (prestador: IPrestadorServico): Promise<IPrestadorServico> {
  if (prestador.id && prestador.id > 0) {
    const { data } = await api.put(`prestador-servico/${prestador.id}`, prestador)
    return data
  }
  const { data } = await api.post('prestador-servico', prestador)
  return data
}

export async function deletarPrestadorService (id: number): Promise<void> {
  await api.delete(`prestador-servico/${id}`)
}

export async function carregarCondominioService (): Promise<ICondominio | null> {
  const { data } = await api.get('condominio')
  return data
}

export async function salvarCondominioService (condominio: ICondominio): Promise<ICondominio> {
  const { data } = await api.put(`condominio/${condominio.id}`, condominio)
  return data
}
