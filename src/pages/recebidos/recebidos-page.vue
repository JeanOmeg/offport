<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Recebidos e Encomendas
          </div>
          <div class='text-body2 text-grey-6'>
            Registre entregas recebidas na portaria e controle a retirada pelos moradores.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregar' />
          <q-btn unelevated no-caps color='primary' icon='redeem' label='Novo Recebido' @click='abrirNovo' />
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <q-input v-model='busca' outlined dense clearable placeholder='Buscar por destinatário, apartamento, descrição ou rastreio...'>
          <template #prepend>
            <q-icon name='search' color='secondary' />
          </template>
        </q-input>
      </q-card>

      <q-card flat class='offport-card overflow-hidden'>
        <q-table flat class='offport-table' :rows='lista_filtrada' :columns='colunas' row-key='id' :loading='carregando' :rows-per-page-options='[10, 25, 50]' rows-per-page-label='Registros por página'>
          <template #body-cell-status='props'>
            <q-td :props='props'>
              <q-badge :color='props.row.status === "Retirado" ? "positive" : "warning"' :label='props.row.status' rounded class='q-px-sm q-py-xs' />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn v-if='props.row.status !== "Retirado"' flat round dense size='sm' color='positive' icon='check_circle' aria-label='Registrar retirada' @click='registrarRetirada(props.row)'>
                <q-tooltip>Registrar retirada</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' :color='$q.dark.isActive ? "light-blue-3" : "primary"' icon='edit' aria-label='Editar recebido' @click='editar(props.row)'>
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='negative' icon='delete' aria-label='Excluir recebido' @click='confirmarExclusao(props.row)'>
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='redeem' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium q-mb-sm'>
                Nenhuma encomenda registrada
              </div>
              <q-btn unelevated no-caps color='primary' icon='redeem' label='Registrar primeira encomenda' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ form.id ? 'Editar Recebido' : 'Novo Recebido' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' @click='popup = false' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.destinatario' label='Destinatário *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o destinatário' ]" />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.apartamento' type='number' label='Apartamento *' lazy-rules :rules="[ (v) => Number(v) > 0 || 'Informe o apto' ]" />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.bloco' label='Bloco' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.descricao' label='Descrição do volume *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe a descrição' ]" />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.codigo_rastreio' label='Código de Rastreio' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.entregador' label='Transportadora / Entregador' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.recebido_por' label='Recebido por (Porteiro)' />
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
import { LocalStorage, useQuasar } from 'quasar'
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificação } from 'src/utils/loading-notify-utils'
import { listarModuloService, salvarModuloService, deletarModuloService } from 'src/services/dominio/modulos-service'

export default defineComponent({
  name: 'recebidos-page',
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
      { name: 'destinatario', required: true, label: 'Destinatário', align: 'left', field: (r: any) => r.destinatario, sortable: true },
      { name: 'unidade', label: 'Unidade', align: 'left', field: (r: any) => `Apto ${r.apartamento}${r.bloco ? ` · Bl. ${r.bloco}` : ''}` },
      { name: 'descricao', label: 'Volume', align: 'left', field: (r: any) => r.descricao },
      { name: 'recebido_por', label: 'Recebido por', align: 'left', field: (r: any) => r.recebido_por },
      { name: 'retirado_por', label: 'Retirado por', align: 'left', field: (r: any) => r.retirado_por || '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: any) => r.id }
    ]

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      if (!t) return lista.value
      return lista.value.filter((i) => [i.destinatario, String(i.apartamento), i.bloco, i.descricao, i.codigo_rastreio].some((c) => (c || '').toLowerCase().includes(t)))
    })

    async function carregar () {
      carregando.value = true
      try {
        lista.value = await listarModuloService('recebido')
      } catch {
        exibirNotificação('Erro ao carregar recebidos', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      form.value = { recebido_por: (LocalStorage.getItem('nome') as string) || '', status: 'Aguardando retirada' }
      popup.value = true
    }

    function editar (row: any) {
      form.value = { ...row }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarModuloService('recebido', { ...form.value })
        await carregar()
        popup.value = false
        exibirNotificação('Encomenda salva com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar encomenda', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function registrarRetirada (row: any) {
      $q.dialog({
        title: 'Registrar retirada',
        message: `Quem retirou a encomenda de "${row.destinatario}"?`,
        prompt: { model: row.destinatario, type: 'text' },
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Confirmar retirada', color: 'positive', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async (retirado_por: string) => {
        try {
          await salvarModuloService('recebido', {
            ...row,
            status: 'Retirado',
            retirado_por: retirado_por || row.destinatario,
            data_retirada: new Date().toISOString()
          })
          await carregar()
          exibirNotificação('Retirada registrada com sucesso!', 'check_circle', 'positive')
        } catch {
          exibirNotificação('Erro ao registrar retirada', 'error', 'negative')
        }
      })
    }

    function confirmarExclusao (row: any) {
      $q.dialog({
        title: 'Excluir encomenda',
        message: `Deseja excluir o registro de "${row.destinatario}"?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        await deletarModuloService('recebido', Number(row.id))
        await carregar()
        exibirNotificação('Registro excluído!', 'check_circle', 'positive')
      })
    }

    onMounted(carregar)
    return { lista_filtrada, colunas, form, busca, carregando, salvando, popup, carregar, abrirNovo, editar, salvar, registrarRetirada, confirmarExclusao }
  }
})
</script>
