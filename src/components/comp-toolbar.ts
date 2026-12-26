import { computed, defineComponent, ref } from 'vue'
import menuToolbar from './comp-menu-toolbar.vue'
import { LocalStorage, useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import { removeLoginStorage } from '../utils/remove-login-storage'
import { ETipoUsuario } from '../enum/tipo-usuario-enum'

export default defineComponent({
  name: 'toolbar',

  components: {
    menuToolbar
  },

  async mounted () {
    const dark_salvo = LocalStorage.getItem('dark_mode')
    if (typeof dark_salvo === 'boolean') {
      this.$q.dark.set(dark_salvo)
    }
    this.carregarDadosUsuario()
    await this.logout()
  },

  setup () {
    const router = useRouter()
    const route = useRoute()
    const $q = useQuasar()
    const logado = ref(false)
    const admin = ref(false)
    const nome_usuario = ref('')
    const drawer_aberto = ref(true)
    const mini_drawer = ref(false)

    function carregarDadosUsuario () {
      logado.value = Boolean(LocalStorage.getItem('logado'))
      nome_usuario.value = (LocalStorage.getItem('nome') as string) || ''
    }

    async function logout (_logado?: boolean, _sair?: boolean) {
      carregarDadosUsuario()
      await removeLoginStorage($q, router, _logado, _sair)
    }

    function confirmarLogout () {
      $q.dialog({
        title: 'Sair do sistema',
        message: 'Deseja realmente encerrar sua sessão no offPort?',
        cancel: {
          label: 'Cancelar',
          flat: true,
          noCaps: true
        },
        ok: {
          label: 'Sair',
          color: 'negative',
          unelevated: true,
          noCaps: true
        },
        persistent: true
      }).onOk(async () => {
        await logout(false)
      })
    }

    function alternarMenu () {
      if ($q.screen.lt.md) {
        mini_drawer.value = false
        drawer_aberto.value = !drawer_aberto.value
      } else {
        drawer_aberto.value = true
        mini_drawer.value = !mini_drawer.value
      }
    }

    function alternarTema () {
      $q.dark.toggle()
      LocalStorage.set('dark_mode', $q.dark.isActive)
    }

    function verificaAdmin () {
      admin.value = Number(LocalStorage.getItem('id_tipo_usuario')) === ETipoUsuario.sindico
      return admin.value
    }

    const perfil_usuario = computed(() => {
      return Number(LocalStorage.getItem('id_tipo_usuario')) === ETipoUsuario.sindico
        ? 'Síndico'
        : 'Controlador'
    })

    const lista_menu = ref([
      { title: 'Início', route: '/dashboard', icon: 'dashboard', em_breve: false },
      { title: 'Visitantes', route: '/visitantes', icon: 'escalator_warning', em_breve: false },
      { title: 'Prestadores', route: '/prestadores', icon: 'engineering', em_breve: false },
      { title: 'Recebidos', route: '/recebidos', icon: 'redeem', em_breve: false },
      { title: 'Reservas', route: '/reservas', icon: 'calendar_month', em_breve: false },
      { title: 'Moradores', route: '/moradores', icon: 'groups', em_breve: false },
      { title: 'Garagem', route: '/garagem', icon: 'drive_eta', em_breve: false },
      { title: 'Ocorrências', route: '/ocorrencias', icon: 'report', em_breve: false },
      { title: 'Perfil', route: '/perfil', icon: 'person', em_breve: false }
    ])

    const lista_menu_admin = ref([
      { title: 'Condomínio', route: '/condominio', icon: 'apartment', em_breve: false, apenas_admin: false },
      { title: 'Controladores', route: '/controladores', icon: 'manage_accounts', em_breve: false, apenas_admin: true },
      { title: 'Configurações', route: '/configuracoes', icon: 'settings', em_breve: false, apenas_admin: true }
    ])

    const lista_menu_admin_visivel = computed(() => {
      const eh_admin = verificaAdmin()
      return lista_menu_admin.value.filter((item) => !item.apenas_admin || eh_admin)
    })

    const pagina = ref('Início')

    const titulo_pagina = computed(() => {
      if (route.path.startsWith('/dashboard')) return 'Painel da Portaria'
      if (route.path.startsWith('/visitantes')) return 'Controle de Visitantes'
      if (route.path.startsWith('/prestadores')) return 'Prestadores de Serviço'
      if (route.path.startsWith('/recebidos')) return 'Recebidos e Encomendas'
      if (route.path.startsWith('/reservas')) return 'Reservas de Áreas Comuns'
      if (route.path.startsWith('/moradores')) return 'Cadastro de Moradores'
      if (route.path.startsWith('/garagem')) return 'Controle de Garagem'
      if (route.path.startsWith('/ocorrencias')) return 'Livro de Ocorrências'
      if (route.path.startsWith('/perfil')) return 'Meu Perfil'
      if (route.path.startsWith('/condominio')) return 'Condomínio'
      if (route.path.startsWith('/controladores')) return 'Controladores de Acesso'
      if (route.path.startsWith('/configuracoes')) return 'Configurações'
      return pagina.value
    })

    return {
      lista_menu,
      lista_menu_admin,
      lista_menu_admin_visivel,
      logado,
      admin,
      nome_usuario,
      perfil_usuario,
      drawer_aberto,
      mini_drawer,
      router,
      pagina,
      titulo_pagina,
      carregarDadosUsuario,
      logout,
      confirmarLogout,
      alternarMenu,
      alternarTema,
      removeLoginStorage,
      verificaAdmin
    }
  }
})
