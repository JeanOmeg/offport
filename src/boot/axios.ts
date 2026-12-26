import { boot } from 'quasar/wrappers'
import axios, { AxiosInstance } from 'axios'
import { LocalStorage, Notify } from 'quasar'
import { limparSessaoLocal } from 'src/utils/remove-login-storage'

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $axios: AxiosInstance
    $api: AxiosInstance
  }
}

const api = axios.create({
  baseURL: process.env.API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = LocalStorage.getItem('token') as string | null
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let redirecionando_401 = false

export default boot(({ app, router }) => {
  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const url = String(error?.config?.url || '')
      const eh_logout = url.includes('logout')
      if (
        error?.response?.status === 401 &&
        !eh_logout &&
        router.currentRoute.value.name !== 'login-page' &&
        !redirecionando_401
      ) {
        redirecionando_401 = true
        try {
          limparSessaoLocal()
          Notify.create({
            message: 'Sessão expirada. Faça login novamente.',
            icon: 'lock_clock',
            color: 'warning',
            position: 'top-right'
          })
          await router.push({ name: 'login-page' })
        } finally {
          redirecionando_401 = false
        }
      }
      return Promise.reject(error)
    }
  )

  app.config.globalProperties.$axios = axios
  app.config.globalProperties.$api = api
})

export { api }
