import { defineComponent, onMounted, ref } from 'vue'
import { LocalStorage, useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { ILogin } from 'src/interfaces/login-interface'
import { limparSessaoLocal } from 'src/utils/remove-login-storage'
import { setLoginStorage } from 'src/utils/set-login-storage'
import loginService from 'src/services/login/login-service'

export default defineComponent({
  name: 'login-page',

  setup () {
    const $q = useQuasar()
    const router = useRouter()
    const formulario = ref({} as ILogin)
    const mostrar_senha = ref(false)
    const carregando = ref(false)

    onMounted(() => {
      if (!LocalStorage.getItem('logado') || !LocalStorage.getItem('token')) {
        limparSessaoLocal()
      }
    })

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
        const usuario: ILogin = {
          login: formulario.value.login.trim(),
          senha: formulario.value.senha
        }
        const data = await loginService(usuario)

        await setLoginStorage(data)
        $q.notify({
          message: `Bem-vindo, ${data.nome}!`,
          icon: 'check_circle',
          color: 'positive',
          position: 'top-right'
        })
        await router.push({ name: 'dashboard' })
      } catch (error: any) {
        const mensagem = !error?.response
          ? 'Servidor local indisponível. Verifique se o backend está em execução.'
          : (error?.response?.data?.erro || 'Confira seu Login e/ou Senha!')
        $q.notify({
          message: mensagem,
          icon: 'error',
          color: 'negative',
          position: 'top-right'
        })
        limparSessaoLocal()
      } finally {
        carregando.value = false
      }
    }

    return {
      router,
      formulario,
      mostrar_senha,
      carregando,
      alternarTema,
      enviarLogin
    }
  }
})
