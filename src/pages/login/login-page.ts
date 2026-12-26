import { defineComponent, ref } from 'vue'
import { LocalStorage, useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { ILogin } from 'src/interfaces/login-interface'
import { removeLoginStorage } from 'src/utils/remove-login-storage'
import { setLoginStorage } from 'src/utils/set-login-storage'
import loginService from 'src/services/login/login-service'

export default defineComponent({
  name: 'login-page',

  async created () {
    const dark_salvo = LocalStorage.getItem('dark_mode')
    if (typeof dark_salvo === 'boolean') {
      this.$q.dark.set(dark_salvo)
    }
    await this.logout()
  },

  setup () {
    const $q = useQuasar()
    const router = useRouter()
    const formulario = ref({} as ILogin)
    const mostrar_senha = ref(false)
    const carregando = ref(false)

    function alternarTema () {
      $q.dark.toggle()
      LocalStorage.set('dark_mode', $q.dark.isActive)
    }

    async function enviarLogin () {
      if (!formulario.value.login || !formulario.value.senha) {
        $q.notify({
          message: 'Confira seu Login e/ou Senha!',
          icon: 'error',
          color: 'negative',
          position: 'top-right'
        })
        return
      }

      carregando.value = true
      try {
        const usuario: ILogin = { login: formulario.value.login, senha: formulario.value.senha }
        const data = await loginService(usuario)

        await setLoginStorage(data)
        $q.notify({
          message: `Bem-vindo, ${data.nome}!`,
          icon: 'check_circle',
          color: 'positive',
          position: 'top-right'
        })
        await router.push({ name: 'dashboard' })
      } catch (error) {
        $q.notify({
          message: 'Confira seu Login e/ou Senha!',
          icon: 'error',
          color: 'negative',
          position: 'top-right'
        })
        await logout()
      } finally {
        carregando.value = false
      }
    }

    async function logout (_logado?: boolean, _sair?: boolean) {
      await removeLoginStorage($q, router, _logado, _sair)
    }

    return {
      router,
      formulario,
      mostrar_senha,
      carregando,
      alternarTema,
      enviarLogin,
      removeLoginStorage,
      logout
    }
  }
})
