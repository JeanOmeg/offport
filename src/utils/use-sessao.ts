import { computed, ref } from 'vue'
import { LocalStorage } from 'quasar'
import { ETipoUsuario } from 'src/enum/tipo-usuario-enum'

const logado_ref = ref(Boolean(LocalStorage.getItem('logado') && LocalStorage.getItem('token')))
const nome_usuario_ref = ref((LocalStorage.getItem('nome') as string) || '')
const id_tipo_usuario_ref = ref(Number(LocalStorage.getItem('id_tipo_usuario')) || 0)

export function sincronizarSessao (): void {
  logado_ref.value = Boolean(LocalStorage.getItem('logado') && LocalStorage.getItem('token'))
  nome_usuario_ref.value = (LocalStorage.getItem('nome') as string) || ''
  id_tipo_usuario_ref.value = Number(LocalStorage.getItem('id_tipo_usuario')) || 0
}

export function useSessao () {
  const is_admin = computed(() => id_tipo_usuario_ref.value === ETipoUsuario.sindico)
  const perfil_usuario = computed(() => (is_admin.value ? 'Síndico' : 'Controlador'))

  return {
    logado: logado_ref,
    nome_usuario: nome_usuario_ref,
    id_tipo_usuario: id_tipo_usuario_ref,
    is_admin,
    perfil_usuario,
    sincronizarSessao
  }
}
