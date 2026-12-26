import { computed, defineComponent, onMounted, ref } from 'vue'
import { LocalStorage, useQuasar } from 'quasar'
import { IColuna } from 'src/interfaces/coluna-interface'
import { IUsuario } from 'app/src-backend/interfaces/usuario/usuario-interface'
import { exibirNotificação } from 'src/utils/loading-notify-utils'
import {
  listarUsuariosService,
  salvarUsuarioService,
  deletarUsuarioService,
  alterarSenhaService,
  alterarSenhaUsuarioService,
  resetarSenhaUsuarioService
} from 'src/services/usuarios/usuario-service'

export default defineComponent({
  name: 'controladores',

  setup () {
    const $q = useQuasar()
    const lista_usuarios = ref([] as IUsuario[])
    const usuario_form = ref({} as IUsuario)
    const busca_rapida = ref('')
    const carregando = ref(false)
    const salvando = ref(false)
    const popup_usuario = ref(false)
    const popup_senha = ref(false)
    const salvando_senha = ref(false)
    const senha_form = ref({ atual: '', nova: '', confirmacao: '' })
    const popup_senha_usuario = ref(false)
    const salvando_senha_usuario = ref(false)
    const mostrar_senha_alvo = ref(false)
    const usuario_senha_alvo = ref({} as IUsuario)
    const senha_usuario_form = ref({ nova: '', confirmacao: '' })
    const visualizar = ref(false)
    const mostrar_senha = ref(false)
    const id_usuario_logado = Number(LocalStorage.getItem('id_usuario'))

    const opcoes_perfil = [
      { label: 'Controlador de Acesso', value: 1 },
      { label: 'Síndico (Administrador)', value: 2 }
    ]

    const colunas = ref([
      { name: 'perfil', label: 'Perfil', align: 'left', field: (row: IUsuario) => row.id_tipo_usuario, sortable: true },
      { name: 'nome', required: true, label: 'Nome', align: 'left', field: (row: IUsuario) => row.nome, sortable: true },
      { name: 'login', label: 'Login', align: 'left', field: (row: IUsuario) => row.login, sortable: true },
      { name: 'email', label: 'E-mail', align: 'left', field: (row: IUsuario) => row.email, sortable: true },
      { name: 'telefone', label: 'Telefone', align: 'left', field: (row: IUsuario) => row.telefone },
      { name: 'turno', label: 'Turno', align: 'left', field: (row: IUsuario) => row.turno || '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (row: IUsuario) => row.id }
    ] as IColuna[])

    const usuarios_filtrados = computed(() => {
      const termo = (busca_rapida.value || '').trim().toLowerCase()
      if (!termo) {
        return lista_usuarios.value
      }
      return lista_usuarios.value.filter((u) => {
        return [u.nome, u.login, u.email, u.funcao, u.turno, u.empresa]
          .some((c) => (c || '').toLowerCase().includes(termo))
      })
    })

    const total_controladores = computed(() => {
      return usuarios_filtrados.value.filter((u) => Number(u.id_tipo_usuario) === 1).length
    })

    const total_sindicos = computed(() => {
      return usuarios_filtrados.value.filter((u) => Number(u.id_tipo_usuario) === 2).length
    })

    async function carregarUsuarios () {
      carregando.value = true
      try {
        lista_usuarios.value = await listarUsuariosService()
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao carregar usuários!', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovoUsuario () {
      visualizar.value = false
      mostrar_senha.value = false
      usuario_form.value = {
        id_tipo_usuario: 1,
        funcao: 'Controlador de Acesso',
        turno: 'Seg a Sex, 08:00 às 17:00',
        empresa: 'Condomínio Terra Nova',
        bairro: '',
        cidade: '',
        observacao: ''
      } as IUsuario
      popup_usuario.value = true
    }

    function visualizarUsuario (row: IUsuario) {
      visualizar.value = true
      usuario_form.value = { ...row, senha: '' }
      popup_usuario.value = true
    }

    function editarUsuario (row: IUsuario) {
      visualizar.value = false
      mostrar_senha.value = false
      usuario_form.value = { ...row, senha: '' }
      popup_usuario.value = true
    }

    async function salvarUsuario () {
      salvando.value = true
      try {
        await salvarUsuarioService({ ...usuario_form.value })
        await carregarUsuarios()
        exibirNotificação('Usuário salvo com sucesso!', 'check_circle', 'positive')
        fecharModal()
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar usuário!', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function confirmarExclusao (row: IUsuario) {
      $q.dialog({
        title: 'Excluir usuário',
        message: `Deseja realmente excluir o usuário "${row.nome}" (${row.login})?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        carregando.value = true
        try {
          await deletarUsuarioService(Number(row.id))
          await carregarUsuarios()
          exibirNotificação('Usuário excluído com sucesso!', 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificação(error?.response?.data?.erro || 'Erro ao excluir usuário!', 'error', 'negative')
        } finally {
          carregando.value = false
        }
      })
    }

    function fecharModal () {
      popup_usuario.value = false
      visualizar.value = false
      usuario_form.value = {} as IUsuario
    }

    function abrirModalSenha () {
      senha_form.value = { atual: '', nova: '', confirmacao: '' }
      popup_senha.value = true
    }

    async function alterarMinhaSenha () {
      salvando_senha.value = true
      try {
        await alterarSenhaService(senha_form.value.atual, senha_form.value.nova)
        popup_senha.value = false
        senha_form.value = { atual: '', nova: '', confirmacao: '' }
        exibirNotificação('Senha alterada com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao alterar senha!', 'error', 'negative')
      } finally {
        salvando_senha.value = false
      }
    }

    function abrirModalSenhaUsuario (row: IUsuario) {
      usuario_senha_alvo.value = { ...row }
      senha_usuario_form.value = { nova: '', confirmacao: '' }
      mostrar_senha_alvo.value = false
      popup_senha_usuario.value = true
    }

    async function salvarSenhaUsuario () {
      salvando_senha_usuario.value = true
      try {
        await alterarSenhaUsuarioService(Number(usuario_senha_alvo.value.id), senha_usuario_form.value.nova)
        popup_senha_usuario.value = false
        exibirNotificação(`Senha de ${usuario_senha_alvo.value.nome} alterada com sucesso!`, 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao alterar senha do usuário!', 'error', 'negative')
      } finally {
        salvando_senha_usuario.value = false
      }
    }

    function confirmarResetSenha (row: IUsuario) {
      $q.dialog({
        title: 'Resetar senha',
        message: `Deseja resetar a senha de "${row.nome}" (${row.login}) para a senha padrão do sistema?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Resetar senha', color: 'warning', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        try {
          const resp = await resetarSenhaUsuarioService(Number(row.id))
          exibirNotificação(`Senha de ${row.nome} resetada para "${resp.senha_padrao}"!`, 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificação(error?.response?.data?.erro || 'Erro ao resetar senha!', 'error', 'negative')
        }
      })
    }

    onMounted(async () => {
      await carregarUsuarios()
    })

    return {
      colunas,
      lista_usuarios,
      usuarios_filtrados,
      total_controladores,
      total_sindicos,
      usuario_form,
      busca_rapida,
      carregando,
      salvando,
      popup_usuario,
      popup_senha,
      salvando_senha,
      senha_form,
      popup_senha_usuario,
      salvando_senha_usuario,
      mostrar_senha_alvo,
      usuario_senha_alvo,
      senha_usuario_form,
      visualizar,
      mostrar_senha,
      opcoes_perfil,
      id_usuario_logado,
      carregarUsuarios,
      abrirNovoUsuario,
      visualizarUsuario,
      editarUsuario,
      salvarUsuario,
      confirmarExclusao,
      fecharModal,
      abrirModalSenha,
      alterarMinhaSenha,
      abrirModalSenhaUsuario,
      salvarSenhaUsuario,
      confirmarResetSenha
    }
  }
})
