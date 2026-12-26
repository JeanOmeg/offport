import { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('src/layouts/layout-deslogado.vue'),
    children: [{ path: '', name: 'login-page', component: () => import('src/pages/login/login-page.vue') }]
  },
  {
    path: '/dashboard',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'dashboard', component: () => import('src/pages/dashboard/dashboard-page.vue') }]
  },
  {
    path: '/visitantes',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'visitantes', component: () => import('src/pages/visitantes/visitantes.vue') }]
  },
  {
    path: '/prestadores',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'prestadores', component: () => import('src/pages/prestadores/prestadores-page.vue') }]
  },
  {
    path: '/recebidos',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'recebidos', component: () => import('src/pages/recebidos/recebidos-page.vue') }]
  },
  {
    path: '/reservas',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'reservas', component: () => import('src/pages/reservas/reservas-page.vue') }]
  },
  {
    path: '/moradores',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'moradores', component: () => import('src/pages/moradores/moradores-page.vue') }]
  },
  {
    path: '/garagem',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'garagem', component: () => import('src/pages/garagem/garagem-page.vue') }]
  },
  {
    path: '/ocorrencias',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'ocorrencias', component: () => import('src/pages/ocorrencias/ocorrencias-page.vue') }]
  },
  {
    path: '/perfil',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'perfil', component: () => import('src/pages/perfil/perfil-page.vue') }]
  },
  {
    path: '/condominio',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'condominio', component: () => import('src/pages/condominio/condominio-page.vue') }]
  },
  {
    path: '/controladores',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true, roles: [2] },
    children: [{ path: '', name: 'controladores', component: () => import('src/pages/controladores/controladores.vue') }]
  },
  {
    path: '/configuracoes',
    component: () => import('src/layouts/layout-padrao.vue'),
    meta: { requiresAuth: true, roles: [2] },
    children: [{ path: '', name: 'configuracoes', component: () => import('src/pages/configuracoes/configuracoes-page.vue') }]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('src/pages/error-not-found.vue')
  }
]

export default routes
