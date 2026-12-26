<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Livro de Ocorrências
          </div>
          <div class='text-body2 text-grey-6'>
            Registre incidentes, chamados de manutenção e ocorrências do turno.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregar' />
          <q-btn unelevated no-caps color='primary' icon='report' label='Nova Ocorrência' @click='abrirNovo' />
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <div class='row items-center q-col-gutter-sm'>
          <div class='col-12 col-md'>
            <q-input v-model='busca' outlined dense clearable placeholder='Buscar por título, categoria, prioridade, descrição ou unidade...'>
              <template #prepend>
                <q-icon name='search' color='secondary' />
              </template>
            </q-input>
          </div>
          <div class='col-12 col-md-auto'>
            <q-btn-toggle
              v-model='filtro_status'
              no-caps
              unelevated
              spread
              toggle-color='primary'
              :options="[
                { label: 'Todas', value: 'todos' },
                { label: 'Abertas', value: 'Aberta' },
                { label: 'Em andamento', value: 'Em andamento' },
                { label: 'Resolvidas', value: 'Resolvida' }
              ]"
            />
          </div>
        </div>
      </q-card>

      <q-card flat class='offport-card overflow-hidden'>
        <q-table
          flat
          class='offport-table'
          :rows='lista_filtrada'
          :columns='colunas'
          row-key='id'
          :loading='carregando'
          :dense='$q.screen.lt.lg'
          :rows-per-page-options='[10, 25, 50]'
          rows-per-page-label='Registros por página'
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} ocorrências`'
        >
          <template #body-cell-status='props'>
            <q-td :props='props'>
              <q-badge
                :color='props.row.status === "Resolvida" ? "positive" : props.row.status === "Em andamento" ? "secondary" : "negative"'
                :label='props.row.status'
                rounded
                class='q-px-sm q-py-xs'
              />
            </q-td>
          </template>

          <template #body-cell-prioridade='props'>
            <q-td :props='props'>
              <q-badge
                outline
                :color='props.row.prioridade === "Alta" ? "negative" : props.row.prioridade === "Média" ? "warning" : "secondary"'
                :label='props.row.prioridade'
              />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn v-if='props.row.status !== "Resolvida"' flat round dense size='sm' color='positive' icon='check_circle' aria-label='Resolver ocorrência' @click='marcarResolvida(props.row)'>
                <q-tooltip>Marcar como resolvida</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='secondary' icon='visibility' aria-label='Visualizar ocorrência' @click='visualizarRegistro(props.row)'>
                <q-tooltip>Visualizar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' :color='$q.dark.isActive ? "light-blue-3" : "primary"' icon='edit' aria-label='Editar ocorrência' @click='editar(props.row)'>
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='negative' icon='delete' aria-label='Excluir ocorrência' @click='confirmarExclusao(props.row)'>
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='report' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium q-mb-sm'>
                {{ tem_filtro ? 'Nenhuma ocorrência encontrada para o filtro aplicado' : 'Nenhuma ocorrência registrada' }}
              </div>
              <q-btn v-if='tem_filtro' outline no-caps color='secondary' icon='filter_alt_off' label='Limpar filtros' @click='limparFiltros' />
              <q-btn v-else unelevated no-caps color='primary' icon='report' label='Registrar primeira ocorrência' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ visualizar ? 'Detalhes da Ocorrência' : form.id ? 'Editar Ocorrência' : 'Nova Ocorrência' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' :disable='salvando' @click='fecharModal' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.titulo' label='Título *' :readonly='visualizar' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o título' ]" />
              <q-select class='col-12 col-sm-6' outlined dense v-model='form.categoria' :options="['Segurança', 'Barulho', 'Manutenção', 'Visitante', 'Garagem', 'Outros']" label='Categoria' :readonly='visualizar' />
              <q-select class='col-12 col-sm-4' outlined dense v-model='form.prioridade' :options="['Baixa', 'Média', 'Alta']" label='Prioridade' :readonly='visualizar' />
              <q-select class='col-12 col-sm-4' outlined dense v-model='form.status' :options="['Aberta', 'Em andamento', 'Resolvida']" label='Status' :readonly='visualizar' />
              <q-input class='col-12 col-sm-4' outlined dense v-model='form.registrado_por' label='Registrado por' :readonly='visualizar' />
              <q-input class='col-12 col-sm-6' outlined dense v-model.number='form.apartamento' type='number' label='Apartamento (opcional)' :readonly='visualizar' lazy-rules :rules='[ regraInteiroPositivo(false) ]' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.bloco' label='Bloco (opcional)' :readonly='visualizar' />
              <q-input class='col-12' outlined dense type='textarea' autogrow v-model='form.descricao' label='Descrição *' :readonly='visualizar' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Descreva a ocorrência' ]" />
              <q-input class='col-12' outlined dense type='textarea' autogrow v-model='form.resolucao' label='Resolução / Providências' :readonly='visualizar' />
            </div>
          </q-card-section>
          <q-separator />
          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <template v-if='visualizar'>
              <q-btn flat no-caps :color='$q.dark.isActive ? "grey-4" : "grey-7"' label='Fechar' @click='fecharModal' />
              <q-btn unelevated no-caps color='primary' icon='edit' label='Editar' @click='visualizar = false' />
            </template>
            <template v-else>
              <q-btn flat no-caps :color='$q.dark.isActive ? "grey-4" : "grey-7"' label='Cancelar' :disable='salvando' @click='fecharModal' />
              <q-btn unelevated no-caps color='primary' icon='save' label='Salvar' type='submit' :loading='salvando' />
            </template>
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref } from 'vue'
import { LocalStorage, useQuasar } from 'quasar'
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificacao } from 'src/utils/loading-notify-utils'
import { listarModuloService, salvarModuloService, deletarModuloService } from 'src/services/dominio/modulos-service'
import { compararDatas, formatarDataHoraBr } from 'src/utils/date-utils'
import { regraInteiroPositivo } from 'src/utils/validadores'

export default defineComponent({
  name: 'ocorrencias-page',
  setup () {
    const $q = useQuasar()
    const lista = ref<any[]>([])
    const form = ref<any>({})
    const busca = ref('')
    const filtro_status = ref('todos')
    const carregando = ref(false)
    const salvando = ref(false)
    const popup = ref(false)
    const visualizar = ref(false)

    const colunas: IColuna[] = [
      { name: 'status', label: 'Status', align: 'left', field: (r: any) => r.status, sortable: true },
      { name: 'prioridade', label: 'Prioridade', align: 'left', field: (r: any) => r.prioridade, sortable: true },
      { name: 'titulo', required: true, label: 'Título', align: 'left', field: (r: any) => r.titulo, sortable: true },
      { name: 'categoria', label: 'Categoria', align: 'left', field: (r: any) => r.categoria },
      { name: 'unidade', label: 'Unidade', align: 'left', field: (r: any) => (r.apartamento ? `Apto ${r.apartamento}${r.bloco ? ` · Bl. ${r.bloco}` : ''}` : '—') },
      { name: 'data_ocorrencia', label: 'Data', align: 'left', field: (r: any) => r.data_ocorrencia || r.data_criacao, format: (v: string) => formatarDataHoraBr(v), sortable: true, sort: compararDatas },
      { name: 'registrado_por', label: 'Registrado por', align: 'left', field: (r: any) => r.registrado_por || '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: any) => r.id }
    ]

    const tem_filtro = computed(() => Boolean((busca.value || '').trim() || filtro_status.value !== 'todos'))

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      return lista.value.filter((i) => {
        if (filtro_status.value !== 'todos' && i.status !== filtro_status.value) return false
        if (!t) return true
        return [i.titulo, i.categoria, i.prioridade, i.descricao, i.registrado_por, String(i.apartamento ?? ''), i.bloco]
          .some((c) => (c || '').toLowerCase().includes(t))
      })
    })

    function limparFiltros () {
      busca.value = ''
      filtro_status.value = 'todos'
    }

    function fecharModal () {
      popup.value = false
      visualizar.value = false
      form.value = {}
    }

    async function carregar () {
      carregando.value = true
      try {
        lista.value = await listarModuloService('ocorrencia')
      } catch {
        exibirNotificacao('Erro ao carregar ocorrências', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      visualizar.value = false
      form.value = {
        categoria: 'Segurança',
        prioridade: 'Média',
        status: 'Aberta',
        registrado_por: (LocalStorage.getItem('nome') as string) || ''
      }
      popup.value = true
    }

    function visualizarRegistro (row: any) {
      visualizar.value = true
      form.value = { ...row }
      popup.value = true
    }

    function editar (row: any) {
      visualizar.value = false
      form.value = { ...row }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarModuloService('ocorrencia', { ...form.value })
        await carregar()
        fecharModal()
        exibirNotificacao('Ocorrência salva com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || 'Erro ao salvar ocorrência', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function marcarResolvida (row: any) {
      $q.dialog({
        title: 'Resolver ocorrência',
        message: `Informe a resolução para "${row.titulo}":`,
        prompt: { model: row.resolucao || 'Resolvido pela portaria', type: 'text' },
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Marcar resolvida', color: 'positive', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async (resolucao: string) => {
        carregando.value = true
        try {
          await salvarModuloService('ocorrencia', { ...row, status: 'Resolvida', resolucao })
          await carregar()
          exibirNotificacao('Ocorrência marcada como resolvida!', 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificacao(error?.response?.data?.erro || 'Erro ao resolver ocorrência', 'error', 'negative')
        } finally {
          carregando.value = false
        }
      })
    }

    function confirmarExclusao (row: any) {
      $q.dialog({
        title: 'Excluir ocorrência',
        message: `Deseja excluir "${row.titulo}"?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        carregando.value = true
        try {
          await deletarModuloService('ocorrencia', Number(row.id))
          await carregar()
          exibirNotificacao('Ocorrência excluída!', 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificacao(error?.response?.data?.erro || 'Erro ao excluir ocorrência', 'error', 'negative')
        } finally {
          carregando.value = false
        }
      })
    }

    onMounted(carregar)
    return {
      lista_filtrada,
      colunas,
      form,
      busca,
      filtro_status,
      tem_filtro,
      carregando,
      salvando,
      popup,
      visualizar,
      regraInteiroPositivo,
      limparFiltros,
      fecharModal,
      carregar,
      abrirNovo,
      visualizarRegistro,
      editar,
      salvar,
      marcarResolvida,
      confirmarExclusao
    }
  }
})
</script>
