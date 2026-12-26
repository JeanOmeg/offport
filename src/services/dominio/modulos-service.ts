import { api } from 'boot/axios'

export async function listarModuloService<T> (recurso: string): Promise<T[]> {
  const { data } = await api.get(recurso)
  return data
}

export async function salvarModuloService<T extends { id?: number }> (recurso: string, payload: T): Promise<T> {
  if (payload.id && payload.id > 0) {
    const { data } = await api.put(`${recurso}/${payload.id}`, payload)
    return data
  }
  const { data } = await api.post(recurso, payload)
  return data
}

export async function deletarModuloService (recurso: string, id: number): Promise<void> {
  await api.delete(`${recurso}/${id}`)
}

export async function carregarPerfilService (): Promise<any> {
  const { data } = await api.get('usuario/me')
  return data
}

export async function salvarPerfilService (payload: any): Promise<any> {
  const { data } = await api.put('usuario/me', payload)
  return data
}

export async function carregarConfiguracaoService (): Promise<any> {
  const { data } = await api.get('configuracao')
  return data
}

export async function salvarConfiguracaoService (payload: any): Promise<any> {
  const { data } = await api.put('configuracao', payload)
  return data
}

export async function exportarBackupService (): Promise<any> {
  const { data } = await api.get('configuracao/backup')
  return data
}

export async function importarBackupService (backup: any): Promise<any> {
  const { data } = await api.post('configuracao/restaurar', backup)
  return data
}

export async function enviarBackupEmailService (email_destino?: string): Promise<{ ok: boolean; destino: string }> {
  const { data } = await api.post('configuracao/backup/enviar-email', { email_destino })
  return data
}
