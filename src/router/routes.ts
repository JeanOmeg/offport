import { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('src/layouts/layout-deslogado.vue'),
    children: [
      { path: '', name: 'login-page', component: () => import('src/pages/login/login-page.vue') }
    ]
  },
  {
    path: '/',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('src/pages/dashboard/dashboard-page.vue') },
      { path: 'visitantes', name: 'visitantes', component: () => import('src/pages/visitantes/visitantes.vue') },
      { path: 'prestadores', name: 'prestadores', component: () => import('src/pages/prestadores/prestadores-page.vue') },
      { path: 'recebidos', name: 'recebidos', component: () => import('src/pages/recebidos/recebidos-page.vue') },
      { path: 'reservas', name: 'reservas', component: () => import('src/pages/reservas/reservas-page.vue') },
      { path: 'moradores', name: 'moradores', component: () => import('src/pages/moradores/moradores-page.vue') },
      { path: 'garagem', name: 'garagem', component: () => import('src/pages/garagem/garagem-page.vue') },
      { path: 'ocorrencias', name: 'ocorrencias', component: () => import('src/pages/ocorrencias/ocorrencias-page.vue') },
      { path: 'perfil', name: 'perfil', component: () => import('src/pages/perfil/perfil-page.vue') },
      { path: 'condominio', name: 'condominio', component: () => import('src/pages/condominio/condominio-page.vue') },
      {
        path: 'controladores',
        name: 'controladores',
        meta: { roles: [2] },
        component: () => import('src/pages/controladores/controladores.vue')
      },
      {
        path: 'configuracoes',
        name: 'configuracoes',
        meta: { roles: [2] },
        component: () => import('src/pages/configuracoes/configuracoes-page.vue')
      }
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('src/pages/error-not-found.vue')
  }
]

export default routes
