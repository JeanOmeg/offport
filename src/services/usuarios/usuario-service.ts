import { api } from 'boot/axios'
import { IUsuario } from 'app/src-backend/interfaces/usuario/usuario-interface'

export async function listarUsuariosService (): Promise<IUsuario[]> {
  const { data } = await api.get('usuario')
  return data
}

export async function salvarUsuarioService (usuario: IUsuario): Promise<IUsuario> {
  if (usuario.id && usuario.id > 0) {
    const { data } = await api.put(`usuario/${usuario.id}`, usuario)
    return data
  }
  const { data } = await api.post('usuario/cadastro', usuario)
  return data
}

export async function deletarUsuarioService (id: number): Promise<void> {
  await api.delete(`usuario/${id}`)
}

export async function alterarSenhaService (senha_atual: string, nova_senha: string): Promise<{ ok: boolean; token?: string }> {
  const { data } = await api.put('usuario/alterar-senha', { senha_atual, nova_senha })
  return data
}

export async function alterarSenhaUsuarioService (id: number, nova_senha: string): Promise<void> {
  await api.put(`usuario/${id}/alterar-senha`, { nova_senha })
}

export async function resetarSenhaUsuarioService (id: number): Promise<{ ok: boolean; senha_padrao: string }> {
  const { data } = await api.put(`usuario/${id}/resetar-senha`)
  return data
}
