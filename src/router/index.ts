import { route } from 'quasar/wrappers'
import { LocalStorage, Notify } from 'quasar'
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory
} from 'vue-router'
import routes from './routes'

export default route(function () {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : (process.env.VUE_ROUTER_MODE === 'history' ? createWebHistory : createWebHashHistory)

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(
      process.env.MODE === 'ssr' ? void 0 : process.env.VUE_ROUTER_BASE
    )
  })

  Router.beforeEach((to, _from, next) => {
    const requer_auth = to.matched.some((record) => Boolean(record.meta?.requiresAuth))
    const logado = Boolean(LocalStorage.getItem('logado') && LocalStorage.getItem('token'))
    const tipo_usuario = Number(LocalStorage.getItem('id_tipo_usuario'))

    if (to.name === 'login-page' && logado) {
      return next({ name: 'dashboard' })
    }

    if (requer_auth && !logado) {
      return next({ name: 'login-page' })
    }

    const perfis = to.matched.find((record) => Array.isArray(record.meta?.roles))?.meta?.roles as number[] | undefined
    if (perfis && perfis.length > 0 && !perfis.includes(tipo_usuario)) {
      Notify.create({
        message: 'Acesso restrito ao perfil Síndico.',
        icon: 'block',
        color: 'warning',
        position: 'top-right'
      })
      return next({ name: 'dashboard' })
    }

    return next()
  })

  return Router
})
