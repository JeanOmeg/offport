<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Reservas de Áreas Comuns
          </div>
          <div class='text-body2 text-grey-6'>
            Agende salão de festas, churrasqueira, quadra e demais espaços com bloqueio de conflito.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregar' />
          <q-btn unelevated no-caps color='primary' icon='calendar_month' label='Nova Reserva' @click='abrirNovo' />
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <div class='row items-center q-col-gutter-sm'>
          <div class='col-12 col-md'>
            <q-input v-model='busca' outlined dense clearable placeholder='Buscar por área, morador, data ou apartamento...'>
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
                { label: 'Confirmadas', value: 'Confirmada' },
                { label: 'Pendentes', value: 'Pendente' },
                { label: 'Canceladas', value: 'Cancelada' }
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
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} reservas`'
        >
          <template #body-cell-status='props'>
            <q-td :props='props'>
              <q-badge
                :color='props.row.status === "Confirmada" ? "positive" : props.row.status === "Cancelada" ? "negative" : "warning"'
                :label='props.row.status'
                rounded
                class='q-px-sm q-py-xs'
              />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn flat round dense size='sm' :color='$q.dark.isActive ? "light-blue-3" : "primary"' icon='edit' aria-label='Editar reserva' @click='editar(props.row)'>
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='negative' icon='delete' aria-label='Excluir reserva' @click='confirmarExclusao(props.row)'>
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='calendar_month' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium q-mb-sm'>
                {{ tem_filtro ? 'Nenhuma reserva encontrada para o filtro aplicado' : 'Nenhuma reserva cadastrada' }}
              </div>
              <q-btn v-if='tem_filtro' outline no-caps color='secondary' icon='filter_alt_off' label='Limpar filtros' @click='limparFiltros' />
              <q-btn v-else unelevated no-caps color='primary' icon='calendar_month' label='Criar primeira reserva' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ form.id ? 'Editar Reserva' : 'Nova Reserva' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' :disable='salvando' @click='fecharModal' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-select class='col-12 col-sm-6' outlined dense v-model='form.area' :options='areas' label='Área Comum *' lazy-rules :rules="[ (v) => Boolean(v) || 'Selecione a área' ]" />
              <q-select class='col-12 col-sm-6' outlined dense v-model='form.status' :options="['Confirmada', 'Pendente', 'Cancelada']" label='Status' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.morador' label='Morador *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o morador' ]" />
              <q-input class='col-12 col-sm-3' outlined dense v-model.number='form.apartamento' type='number' label='Apartamento *' lazy-rules :rules='[ regraInteiroPositivo(true, "Informe o apto") ]' />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.bloco' label='Bloco' />
              <q-input class='col-12 col-sm-4' outlined dense stack-label v-model='form.data_reserva' type='date' label='Data *' lazy-rules :rules="[ (v) => Boolean(v) || 'Informe a data' ]" />
              <q-input class='col-12 col-sm-4' outlined dense stack-label v-model='form.horario_inicio' type='time' label='Início *' lazy-rules :rules="[ (v) => Boolean(v) || 'Informe o início' ]" />
              <q-input
                class='col-12 col-sm-4'
                outlined
                dense
                stack-label
                v-model='form.horario_fim'
                type='time'
                label='Término *'
                lazy-rules
                :rules="[
                  (v) => Boolean(v) || 'Informe o término',
                  (v) => (!form.horario_inicio || v > form.horario_inicio) || 'Término deve ser posterior ao início'
                ]"
              />
              <q-input class='col-12' outlined dense type='textarea' autogrow v-model='form.observacao' label='Observações' />
            </div>
          </q-card-section>
          <q-separator />
          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <q-btn flat no-caps :color='$q.dark.isActive ? "grey-4" : "grey-7"' label='Cancelar' :disable='salvando' @click='fecharModal' />
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar' type='submit' :loading='salvando' />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificacao } from 'src/utils/loading-notify-utils'
import { listarModuloService, salvarModuloService, deletarModuloService, carregarConfiguracaoService } from 'src/services/dominio/modulos-service'
import { dataLocalHojeISO, formatarDataBr } from 'src/utils/date-utils'
import { regraInteiroPositivo } from 'src/utils/validadores'

export default defineComponent({
  name: 'reservas-page',
  setup () {
    const $q = useQuasar()
    const lista = ref<any[]>([])
    const form = ref<any>({})
    const busca = ref('')
    const filtro_status = ref('todos')
    const carregando = ref(false)
    const salvando = ref(false)
    const popup = ref(false)
    const areas = ref(['Salão de Festas', 'Churrasqueira', 'Quadra Poliesportiva', 'Espaço Gourmet'])

    const colunas: IColuna[] = [
      { name: 'status', label: 'Status', align: 'left', field: (r: any) => r.status, sortable: true },
      { name: 'area', required: true, label: 'Área', align: 'left', field: (r: any) => r.area, sortable: true },
      { name: 'data_reserva', label: 'Data', align: 'left', field: (r: any) => r.data_reserva, format: (v: string) => formatarDataBr(v), sortable: true },
      { name: 'horario', label: 'Horário', align: 'left', field: (r: any) => `${r.horario_inicio} - ${r.horario_fim}` },
      { name: 'morador', label: 'Morador', align: 'left', field: (r: any) => r.morador },
      { name: 'unidade', label: 'Unidade', align: 'left', field: (r: any) => r.apartamento ? `Apto ${r.apartamento}${r.bloco ? ` · Bl. ${r.bloco}` : ''}` : '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: any) => r.id }
    ]

    const tem_filtro = computed(() => Boolean((busca.value || '').trim() || filtro_status.value !== 'todos'))

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      return lista.value.filter((i) => {
        if (filtro_status.value !== 'todos' && i.status !== filtro_status.value) return false
        if (!t) return true
        return [i.area, i.morador, i.data_reserva, formatarDataBr(i.data_reserva), String(i.apartamento ?? ''), i.bloco]
          .some((c) => (c || '').toLowerCase().includes(t))
      })
    })

    function limparFiltros () {
      busca.value = ''
      filtro_status.value = 'todos'
    }

    function fecharModal () {
      popup.value = false
      form.value = {}
    }

    async function carregar () {
      carregando.value = true
      try {
        const [reservas_result, cfg_result] = await Promise.all([
          listarModuloService('reserva')
            .then((data) => ({ ok: true as const, data }))
            .catch(() => ({ ok: false as const, data: [] })),
          carregarConfiguracaoService().catch(() => null)
        ])
        if (reservas_result.ok) {
          lista.value = reservas_result.data
        } else {
          exibirNotificacao('Erro ao carregar reservas', 'error', 'negative')
        }
        if (cfg_result?.areas_comuns) {
          const lista_areas = String(cfg_result.areas_comuns).split(',').map((a: string) => a.trim()).filter(Boolean)
          if (lista_areas.length > 0) {
            areas.value = lista_areas
          }
        }
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      form.value = { area: areas.value[0], status: 'Confirmada', horario_inicio: '10:00', horario_fim: '18:00', data_reserva: dataLocalHojeISO() }
      popup.value = true
    }

    function editar (row: any) {
      form.value = { ...row }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarModuloService('reserva', { ...form.value })
        await carregar()
        fecharModal()
        exibirNotificacao('Reserva salva com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || 'Erro ao salvar reserva', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function confirmarExclusao (row: any) {
      $q.dialog({
        title: 'Excluir reserva',
        message: `Deseja excluir a reserva de ${row.area} (${formatarDataBr(row.data_reserva)})?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        carregando.value = true
        try {
          await deletarModuloService('reserva', Number(row.id))
          await carregar()
          exibirNotificacao('Reserva excluída!', 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificacao(error?.response?.data?.erro || 'Erro ao excluir reserva', 'error', 'negative')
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
      areas,
      regraInteiroPositivo,
      limparFiltros,
      fecharModal,
      carregar,
      abrirNovo,
      editar,
      salvar,
      confirmarExclusao
    }
  }
})
</script>
