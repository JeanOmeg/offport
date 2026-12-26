import { boot } from 'quasar/wrappers'
import axios, { AxiosInstance } from 'axios'
import { LocalStorage } from 'quasar'

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $axios: AxiosInstance
    $api: AxiosInstance
  }
}

const api = axios.create({
  baseURL: process.env.API_URL,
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

export default boot(({ app, router }) => {
  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error?.response?.status === 401 && router.currentRoute.value.name !== 'login-page') {
        const chaves = ['token', 'refresh_token', 'id_tipo_usuario', 'id_usuario', 'logado', 'login', 'nome']
        for (const chave of chaves) {
          LocalStorage.remove(chave)
        }
        await router.push({ name: 'login-page' })
      }
      return Promise.reject(error)
    }
  )

  app.config.globalProperties.$axios = axios
  app.config.globalProperties.$api = api
})

export { api }
