import { computed, defineComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LocalStorage, useQuasar } from 'quasar'
import { IColuna } from 'src/interfaces/coluna-interface'
import { IVisitante } from 'app/src-backend/interfaces/visitante/visitante-interface'
import { IFiltroVisitante } from 'app/src-backend/interfaces/visitante/filtro-visitante-interface'
import { msg_visitante, exibirNotificacao } from 'src/utils/loading-notify-utils'
import visitanteSalvarService from 'src/services/visitantes/visitante-salvar-service'
import visitanteListarTodosService from 'src/services/visitantes/visitante-listar-todos-service'
import visitanteDeletarService from 'src/services/visitantes/visitante-deletar-service'
import visitanteFiltrarService from 'src/services/visitantes/visitante-filtrar-service'
import { compararDatas, formatarDataHoraBr, paraDatetimeLocal } from 'src/utils/date-utils'
import { mascaraTelefoneDinamica, regraInteiroPositivo } from 'src/utils/validadores'

export default defineComponent({
  name: 'visitantes',

  setup () {
    const $q = useQuasar()
    const lista_visitantes = ref([] as IVisitante[])
    const visitante_cadastro = ref({} as IVisitante)
    const filtro_visitante = ref({} as IFiltroVisitante)
    const busca_rapida = ref('')
    const filtro_status = ref<'todos' | 'presentes' | 'sairam'>('todos')
    const mostrar_filtros = ref(false)
    const carregando_tabela = ref(false)
    const salvando = ref(false)
    const popup_visitante = ref(false)
    const visualizar = ref(false)
    const opcoes_garagem = ref(['Sim', 'Não'])
    const input_busca_rapida = ref<any>(null)

    watch(
      () => visitante_cadastro.value.garagem,
      (valor) => {
        if (valor === 'Não') {
          visitante_cadastro.value.vaga = ''
        }
      }
    )

    const paginacao_inicial = {
      sortBy: 'data_entrada',
      descending: true,
      page: 1,
      rowsPerPage: 10
    }

    const colunas_visitantes = ref([
      { name: 'status', label: 'Status', align: 'left', field: (row: IVisitante) => (row.data_saida ? 'Saiu' : 'No condomínio'), sortable: true },
      { name: 'nome', required: true, label: 'Nome', align: 'left', field: (row: IVisitante) => row.nome, format: val => `${val}`, sortable: true },
      {
        name: 'unidade',
        label: 'Unidade',
        align: 'left',
        field: (row: IVisitante) => {
          const partes: string[] = []
          if (row.apartamento) partes.push(`Apto ${row.apartamento}`)
          if (row.bloco) partes.push(`Bl. ${row.bloco}`)
          return partes.length ? partes.join(' · ') : '—'
        },
        sortable: true
      },
      { name: 'morador', label: 'Autorizado por', align: 'left', field: (row: IVisitante) => row.morador || '—', sortable: true },
      { name: 'controlador', label: 'Controlador', align: 'left', field: (row: IVisitante) => row.controlador || '—', sortable: true },
      { name: 'data_entrada', label: 'Entrada', align: 'left', field: (row: IVisitante) => row.data_entrada, format: (val: string) => formatarDataHoraBr(val), sortable: true, sort: compararDatas },
      { name: 'data_saida', label: 'Saída', align: 'left', field: (row: IVisitante) => row.data_saida, format: (val: string) => formatarDataHoraBr(val), sortable: true, sort: compararDatas },
      { name: 'acoes', label: 'Ações', align: 'right', field: (row: IVisitante) => row.id }
    ] as IColuna[])

    const visitantes_filtrados = computed(() => {
      const termo = (busca_rapida.value || '').trim().toLowerCase()
      return lista_visitantes.value.filter((item) => {
        if (filtro_status.value === 'presentes' && item.data_saida) {
          return false
        }
        if (filtro_status.value === 'sairam' && !item.data_saida) {
          return false
        }
        if (!termo) {
          return true
        }
        const campos = [
          item.nome,
          item.documento,
          item.contato,
          String(item.apartamento ?? ''),
          item.bloco,
          item.morador,
          item.controlador
        ]
        return campos.some((c) => (c || '').toLowerCase().includes(termo))
      })
    })

    const total_presentes = computed(() => {
      return visitantes_filtrados.value.filter((v) => !v.data_saida).length
    })

    const total_saidas = computed(() => {
      return visitantes_filtrados.value.filter((v) => Boolean(v.data_saida)).length
    })

    const filtros_avancados_ativos = computed(() => {
      const ativos: Record<string, string> = {}
      const labels: Record<string, string> = {
        nome: 'Nome',
        apartamento: 'Apartamento',
        bloco: 'Bloco',
        data_entrada: 'Entrada',
        data_saida: 'Saída',
        contato: 'Telefone'
      }
      for (const [chave, valor] of Object.entries(filtro_visitante.value)) {
        if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
          ativos[labels[chave] || chave] = String(valor)
        }
      }
      return ativos
    })

    const tem_filtros_ativos = computed(() => {
      return Boolean(busca_rapida.value) ||
        filtro_status.value !== 'todos' ||
        Object.keys(filtros_avancados_ativos.value).length > 0
    })

    async function listarTodosVisitantes () {
      carregando_tabela.value = true
      try {
        lista_visitantes.value = await visitanteListarTodosService()
      } catch {
        exibirNotificacao(msg_visitante.erro_carregar, 'error', 'negative')
      } finally {
        carregando_tabela.value = false
      }
    }

    async function filtrarVisitante (filtro: IFiltroVisitante) {
      carregando_tabela.value = true
      try {
        lista_visitantes.value = await visitanteFiltrarService(filtro)
      } catch {
        exibirNotificacao(msg_visitante.erro_carregar, 'error', 'negative')
      } finally {
        carregando_tabela.value = false
      }
    }

    async function recarregarVisitantes () {
      if (Object.keys(filtros_avancados_ativos.value).length > 0) {
        await filtrarVisitante(filtro_visitante.value)
      } else {
        await listarTodosVisitantes()
      }
    }

    async function limparFiltros () {
      busca_rapida.value = ''
      filtro_status.value = 'todos'
      filtro_visitante.value = {} as IFiltroVisitante
      await listarTodosVisitantes()
    }

    async function removerFiltroAvancado (label_chave: string) {
      const mapa: Record<string, keyof IFiltroVisitante> = {
        Nome: 'nome',
        Apartamento: 'apartamento',
        Bloco: 'bloco',
        Entrada: 'data_entrada',
        Saída: 'data_saida',
        Telefone: 'contato'
      }
      const campo = mapa[label_chave]
      if (campo) {
        delete filtro_visitante.value[campo]
      }
      await recarregarVisitantes()
    }

    function abrirNovoVisitante () {
      visualizar.value = false
      const nome_logado = (LocalStorage.getItem('nome') as string) || ''
      visitante_cadastro.value = {
        controlador: nome_logado,
        garagem: 'Não',
        data_entrada: paraDatetimeLocal(new Date().toISOString()),
        observacao: ''
      } as IVisitante
      popup_visitante.value = true
    }

    function visualizarVisitante (row: IVisitante) {
      visualizar.value = true
      visitante_cadastro.value = {
        ...row,
        data_entrada: paraDatetimeLocal(row.data_entrada),
        data_saida: paraDatetimeLocal(row.data_saida),
        observacao: row.observacao || ''
      }
      popup_visitante.value = true
    }

    function editarVisitante (row: IVisitante) {
      visualizar.value = false
      visitante_cadastro.value = {
        ...row,
        data_entrada: paraDatetimeLocal(row.data_entrada),
        data_saida: paraDatetimeLocal(row.data_saida),
        observacao: row.observacao || ''
      }
      popup_visitante.value = true
    }

    async function salvarVisitante (visitante: IVisitante) {
      salvando.value = true
      try {
        await visitanteSalvarService({ ...visitante })
        await recarregarVisitantes()
        exibirNotificacao(msg_visitante.visitante_salvo, 'check_circle', 'positive')
        fecharModal()
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || msg_visitante.erro_salvar, 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    async function registrarSaida (row: IVisitante) {
      $q.dialog({
        title: 'Registrar saída',
        message: `Confirmar a saída de "${row.nome}" agora?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Confirmar saída', color: 'positive', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        carregando_tabela.value = true
        try {
          await visitanteSalvarService({
            ...row,
            data_saida: new Date().toISOString()
          })
          await recarregarVisitantes()
          exibirNotificacao('Saída registrada com sucesso!', 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificacao(error?.response?.data?.erro || 'Não foi possível registrar a saída.', 'error', 'negative')
        } finally {
          carregando_tabela.value = false
        }
      })
    }

    function confirmarExclusao (row: IVisitante) {
      $q.dialog({
        title: 'Excluir visitante',
        message: `Tem certeza que deseja excluir o registro de "${row.nome}"? Esta ação não pode ser desfeita.`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        await deletarVisitante(row.id as number)
      })
    }

    async function deletarVisitante (id: number) {
      carregando_tabela.value = true
      try {
        await visitanteDeletarService(id)
        await recarregarVisitantes()
        exibirNotificacao(msg_visitante.visitante_deletado, 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || msg_visitante.erro_deletar, 'error', 'negative')
      } finally {
        carregando_tabela.value = false
      }
    }

    function fecharModal () {
      popup_visitante.value = false
      visualizar.value = false
      visitante_cadastro.value = {} as IVisitante
    }

    function lidarAtalhosTeclado (event: KeyboardEvent) {
      const alvo = event.target as HTMLElement | null
      const em_campo_texto = Boolean(
        alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable)
      )
      if (event.ctrlKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        input_busca_rapida.value?.focus()
      } else if (event.ctrlKey && event.key.toLowerCase() === 'n' && !popup_visitante.value && !em_campo_texto) {
        event.preventDefault()
        abrirNovoVisitante()
      }
    }

    onMounted(async () => {
      window.addEventListener('keydown', lidarAtalhosTeclado)
      await listarTodosVisitantes()
    })

    onBeforeUnmount(() => {
      window.removeEventListener('keydown', lidarAtalhosTeclado)
    })

    return {
      colunas_visitantes,
      lista_visitantes,
      visitantes_filtrados,
      total_presentes,
      total_saidas,
      visitante_cadastro,
      filtro_visitante,
      filtros_avancados_ativos,
      tem_filtros_ativos,
      busca_rapida,
      filtro_status,
      mostrar_filtros,
      carregando_tabela,
      salvando,
      popup_visitante,
      visualizar,
      opcoes_garagem,
      paginacao_inicial,
      input_busca_rapida,
      mascaraTelefoneDinamica,
      regraInteiroPositivo,
      listarTodosVisitantes,
      recarregarVisitantes,
      filtrarVisitante,
      limparFiltros,
      removerFiltroAvancado,
      abrirNovoVisitante,
      visualizarVisitante,
      editarVisitante,
      salvarVisitante,
      registrarSaida,
      confirmarExclusao,
      deletarVisitante,
      fecharModal
    }
  }
})
