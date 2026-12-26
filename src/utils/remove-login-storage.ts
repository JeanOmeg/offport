import { LocalStorage, QVueGlobals } from 'quasar'
import { Router } from 'vue-router'
import { api } from 'boot/axios'
import { IUsuarioStorageString } from '../interfaces/usuario-storage-interface'
import { sincronizarSessao } from './use-sessao'

const notificacao = 'Sessão encerrada!'
const local_storage: IUsuarioStorageString = {
  token: 'token',
  refresh_token: 'refresh_token',
  id_tipo_usuario: 'id_tipo_usuario',
  id_usuario: 'id_usuario',
  logado: 'logado',
  login: 'login',
  nome: 'nome'
}

export function limparSessaoLocal (): void {
  for (const key of Object.values(local_storage)) {
    LocalStorage.remove(key)
  }
  sincronizarSessao()
}

export async function removeLoginStorage (
  $q: QVueGlobals,
  router: Router,
  logado: boolean = true,
  sair: boolean = false
): Promise<void> {
  const usuario_logado = Boolean(LocalStorage.getItem('logado'))
  const token = LocalStorage.getItem('token') as string | null

  if (!logado || sair || !usuario_logado || !token) {
    if (token && (!logado || sair)) {
      try {
        await api.post('logout')
      } catch {
        // Ignora erro de rede ao revogar token localmente
      }
    }
    limparSessaoLocal()
  }

  if (!logado) {
    $q.notify({
      message: notificacao,
      icon: 'logout',
      color: 'info',
      position: 'top-right'
    })
    if (router.currentRoute.value.name !== 'login-page') {
      await router.push({ name: 'login-page' })
    }
  }

  if (sair) {
    window.close()
  }
}
