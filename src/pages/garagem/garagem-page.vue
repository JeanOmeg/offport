<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Controle de Garagem
          </div>
          <div class='text-body2 text-grey-6'>
            Gerencie vagas, veículos cadastrados, placas e ocupação.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregar' />
          <q-btn unelevated no-caps color='primary' icon='drive_eta' label='Nova Vaga' @click='abrirNovo' />
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <q-input v-model='busca' outlined dense clearable placeholder='Buscar por vaga, placa, veículo, morador ou apartamento...'>
          <template #prepend>
            <q-icon name='search' color='secondary' />
          </template>
        </q-input>
      </q-card>

      <q-card flat class='offport-card overflow-hidden'>
        <q-table flat class='offport-table' :rows='lista_filtrada' :columns='colunas' row-key='id' :loading='carregando' :rows-per-page-options='[10, 25, 50]' rows-per-page-label='Registros por página'>
          <template #body-cell-status='props'>
            <q-td :props='props'>
              <q-badge
                :color='props.row.status === "Livre" ? "positive" : props.row.status === "Ocupada" ? "secondary" : "warning"'
                :label='props.row.status'
                rounded
                class='q-px-sm q-py-xs'
              />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn flat round dense size='sm' :color='$q.dark.isActive ? "light-blue-3" : "primary"' icon='edit' aria-label='Editar vaga' @click='editar(props.row)'>
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='negative' icon='delete' aria-label='Excluir vaga' @click='confirmarExclusao(props.row)'>
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='drive_eta' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium q-mb-sm'>
                Nenhuma vaga cadastrada
              </div>
              <q-btn unelevated no-caps color='primary' icon='drive_eta' label='Cadastrar primeira vaga' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ form.id ? 'Editar Vaga' : 'Nova Vaga' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' @click='popup = false' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input class='col-12 col-sm-4' outlined dense v-model='form.vaga' label='Vaga *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe a vaga' ]" />
              <q-select class='col-12 col-sm-4' outlined dense v-model='form.tipo' :options="['Morador', 'Visitante', 'Idoso/PCD']" label='Tipo' />
              <q-select class='col-12 col-sm-4' outlined dense v-model='form.status' :options="['Livre', 'Ocupada', 'Manutenção']" label='Status' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.morador' label='Responsável / Morador' />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.apartamento' type='number' label='Apartamento' />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.bloco' label='Bloco' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.veiculo' label='Veículo (Modelo / Cor)' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.placa' label='Placa' />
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
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificação } from 'src/utils/loading-notify-utils'
import { listarModuloService, salvarModuloService, deletarModuloService } from 'src/services/dominio/modulos-service'

export default defineComponent({
  name: 'garagem-page',
  setup () {
    const $q = useQuasar()
    const lista = ref<any[]>([])
    const form = ref<any>({})
    const busca = ref('')
    const carregando = ref(false)
    const salvando = ref(false)
    const popup = ref(false)

    const colunas: IColuna[] = [
      { name: 'status', label: 'Status', align: 'left', field: (r: any) => r.status, sortable: true },
      { name: 'vaga', required: true, label: 'Vaga', align: 'left', field: (r: any) => r.vaga, sortable: true },
      { name: 'tipo', label: 'Tipo', align: 'left', field: (r: any) => r.tipo },
      { name: 'unidade', label: 'Unidade', align: 'left', field: (r: any) => (r.apartamento ? `Apto ${r.apartamento}${r.bloco ? ` · Bl. ${r.bloco}` : ''}` : '—') },
      { name: 'veiculo', label: 'Veículo', align: 'left', field: (r: any) => r.veiculo || '—' },
      { name: 'placa', label: 'Placa', align: 'left', field: (r: any) => r.placa || '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: any) => r.id }
    ]

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      if (!t) return lista.value
      return lista.value.filter((i) => [i.vaga, i.placa, i.veiculo, i.morador, String(i.apartamento ?? ''), i.bloco].some((c) => (c || '').toLowerCase().includes(t)))
    })

    async function carregar () {
      carregando.value = true
      try {
        lista.value = await listarModuloService('garagem')
      } catch {
        exibirNotificação('Erro ao carregar garagem', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      form.value = { tipo: 'Morador', status: 'Livre' }
      popup.value = true
    }

    function editar (row: any) {
      form.value = { ...row }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarModuloService('garagem', { ...form.value })
        await carregar()
        popup.value = false
        exibirNotificação('Vaga salva com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar vaga', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function confirmarExclusao (row: any) {
      $q.dialog({
        title: 'Excluir vaga',
        message: `Deseja excluir a vaga "${row.vaga}"?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        await deletarModuloService('garagem', Number(row.id))
        await carregar()
        exibirNotificação('Vaga excluída!', 'check_circle', 'positive')
      })
    }

    onMounted(carregar)
    return { lista_filtrada, colunas, form, busca, carregando, salvando, popup, carregar, abrirNovo, editar, salvar, confirmarExclusao }
  }
})
</script>
