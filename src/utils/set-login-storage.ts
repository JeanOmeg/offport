import { LocalStorage } from 'quasar'
import { IUsuarioStorage } from 'src/interfaces/usuario-storage-interface'
import { sincronizarSessao } from './use-sessao'

const CHAVES_PERMITIDAS: Array<keyof IUsuarioStorage> = [
  'token',
  'refresh_token',
  'id_tipo_usuario',
  'id_usuario',
  'logado',
  'login',
  'nome'
]

export async function setLoginStorage (data: Partial<IUsuarioStorage>): Promise<void> {
  const copia: Partial<IUsuarioStorage> = { ...data, logado: true }

  for (const key of CHAVES_PERMITIDAS) {
    if (copia[key] !== undefined && copia[key] !== null) {
      LocalStorage.set(key, copia[key])
    }
  }

  sincronizarSessao()
}
