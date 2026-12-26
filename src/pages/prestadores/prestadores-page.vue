<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Prestadores de Serviço
          </div>
          <div class='text-body2 text-grey-6'>
            Controle entradas, serviços executados, empresas e saídas.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregar' />
          <q-btn unelevated no-caps color='primary' icon='engineering' label='Novo Prestador' @click='abrirNovo' />
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <q-input v-model='busca' outlined dense clearable placeholder='Buscar por nome, documento, serviço, empresa ou unidade...'>
          <template #prepend>
            <q-icon name='search' color='secondary' />
          </template>
        </q-input>
      </q-card>

      <q-card flat class='offport-card overflow-hidden'>
        <q-table
          flat
          class='offport-table'
          :rows='lista_filtrada'
          :columns='colunas'
          row-key='id'
          :loading='carregando'
          :rows-per-page-options='[10, 25, 50]'
          rows-per-page-label='Registros por página'
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} prestadores`'
        >
          <template #body-cell-status='props'>
            <q-td :props='props'>
              <q-badge
                :color='props.row.data_saida ? "blue-grey-5" : "warning"'
                :label='props.row.data_saida ? "Finalizado" : "Em serviço"'
                rounded
                class='q-px-sm q-py-xs'
              />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn v-if='!props.row.data_saida' flat round dense size='sm' color='positive' icon='logout' aria-label='Registrar saída do prestador' @click='registrarSaida(props.row)'>
                <q-tooltip>Registrar saída</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' :color='$q.dark.isActive ? "light-blue-3" : "primary"' icon='edit' aria-label='Editar prestador' @click='editar(props.row)'>
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='negative' icon='delete' aria-label='Excluir prestador' @click='confirmarExclusao(props.row)'>
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='engineering' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium q-mb-sm'>
                Nenhum prestador registrado
              </div>
              <q-btn unelevated no-caps color='primary' icon='engineering' label='Cadastrar prestador' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ form.id ? 'Editar Prestador' : 'Novo Prestador' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' @click='popup = false' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='form.nome' label='Nome *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o nome' ]" />
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='form.documento' label='Documento *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o documento' ]" />
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='form.contato' label='Telefone *' mask='(##) ##### - ####' unmasked-value lazy-rules :rules="[ (v) => (v && v.length >= 10) || 'Informe o telefone' ]" />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.servico' label='Serviço *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o serviço' ]" />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.empresa' label='Empresa' />
              <q-input class='col-12 col-sm-4' outlined dense v-model='form.apartamento' type='number' label='Apartamento' />
              <q-input class='col-12 col-sm-4' outlined dense v-model='form.bloco' label='Bloco' />
              <q-select class='col-12 col-sm-4' outlined dense v-model='form.garagem' :options="['Sim', 'Não']" label='Garagem' />
              <q-input class='col-12 col-sm-6' outlined dense stack-label v-model='form.data_entrada' type='datetime-local' label='Entrada *' />
              <q-input class='col-12 col-sm-6' outlined dense stack-label v-model='form.data_saida' type='datetime-local' label='Saída' clearable />
              <q-input class='col-12' outlined dense type='textarea' autogrow v-model='form.observacao' label='Observações' />
            </div>
          </q-card-section>
          <q-separator />
          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <q-btn flat no-caps color='grey-7' label='Cancelar' @click='popup = false' />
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
import { IPrestadorServico } from 'app/src-backend/interfaces/prestador-servico/prestador-servico-interface'
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificação } from 'src/utils/loading-notify-utils'
import { listarPrestadoresService, salvarPrestadorService, deletarPrestadorService } from 'src/services/dominio/dominio-service'

function paraInputDateTime (valor?: string | null): string {
  if (!valor) return ''
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return valor
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatarData (valor?: string | null): string {
  if (!valor) return '—'
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? valor : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default defineComponent({
  name: 'prestadores-page',

  setup () {
    const $q = useQuasar()
    const lista = ref<IPrestadorServico[]>([])
    const form = ref<IPrestadorServico>({} as IPrestadorServico)
    const busca = ref('')
    const carregando = ref(false)
    const salvando = ref(false)
    const popup = ref(false)

    const colunas: IColuna[] = [
      { name: 'status', label: 'Status', align: 'left', field: (r: IPrestadorServico) => (r.data_saida ? 'Finalizado' : 'Em serviço'), sortable: true },
      { name: 'nome', required: true, label: 'Nome', align: 'left', field: (r: IPrestadorServico) => r.nome, sortable: true },
      { name: 'servico', label: 'Serviço', align: 'left', field: (r: IPrestadorServico) => r.servico, sortable: true },
      { name: 'empresa', label: 'Empresa', align: 'left', field: (r: IPrestadorServico) => r.empresa || '—' },
      { name: 'data_entrada', label: 'Entrada', align: 'left', field: (r: IPrestadorServico) => formatarData(r.data_entrada) },
      { name: 'data_saida', label: 'Saída', align: 'left', field: (r: IPrestadorServico) => formatarData(r.data_saida) },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: IPrestadorServico) => r.id }
    ]

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      if (!t) return lista.value
      return lista.value.filter((p) => [p.nome, p.documento, p.servico, p.empresa, p.bloco].some((c) => (c || '').toLowerCase().includes(t)))
    })

    async function carregar () {
      carregando.value = true
      try {
        lista.value = await listarPrestadoresService()
      } catch {
        exibirNotificação('Erro ao carregar prestadores', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      form.value = { garagem: 'Não', data_entrada: paraInputDateTime(new Date().toISOString()), observacao: '' } as IPrestadorServico
      popup.value = true
    }

    function editar (row: IPrestadorServico) {
      form.value = { ...row, data_entrada: paraInputDateTime(row.data_entrada), data_saida: paraInputDateTime(row.data_saida) }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarPrestadorService({ ...form.value })
        await carregar()
        popup.value = false
        exibirNotificação('Prestador salvo com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar prestador', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function registrarSaida (row: IPrestadorServico) {
      $q.dialog({
        title: 'Registrar saída',
        message: `Confirmar a saída do prestador "${row.nome}"?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Confirmar', color: 'positive', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        try {
          await salvarPrestadorService({ ...row, data_saida: new Date().toISOString() })
          await carregar()
          exibirNotificação('Saída registrada!', 'check_circle', 'positive')
        } catch {
          exibirNotificação('Erro ao registrar saída', 'error', 'negative')
        }
      })
    }

    function confirmarExclusao (row: IPrestadorServico) {
      $q.dialog({
        title: 'Excluir prestador',
        message: `Deseja realmente excluir "${row.nome}"?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        try {
          await deletarPrestadorService(Number(row.id))
          await carregar()
          exibirNotificação('Prestador excluído!', 'check_circle', 'positive')
        } catch {
          exibirNotificação('Erro ao excluir prestador', 'error', 'negative')
        }
      })
    }

    onMounted(carregar)

    return { lista_filtrada, colunas, form, busca, carregando, salvando, popup, carregar, abrirNovo, editar, salvar, registrarSaida, confirmarExclusao }
  }
})
</script>
