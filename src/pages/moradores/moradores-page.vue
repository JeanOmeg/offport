<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Moradores
          </div>
          <div class='text-body2 text-grey-6'>
            Gerencie moradores, apartamentos, contatos e vagas de garagem.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregar' />
          <q-btn unelevated no-caps color='primary' icon='person_add' label='Novo Morador' @click='abrirNovo' />
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <q-input v-model='busca' outlined dense clearable placeholder='Buscar por nome, apartamento, bloco, e-mail ou telefone...'>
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
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} moradores`'
        >
          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn flat round dense size='sm' :color='$q.dark.isActive ? "light-blue-3" : "primary"' icon='edit' aria-label='Editar morador' @click='editar(props.row)'>
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn flat round dense size='sm' color='negative' icon='delete' aria-label='Excluir morador' @click='confirmarExclusao(props.row)'>
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='groups' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium q-mb-sm'>
                Nenhum morador cadastrado
              </div>
              <q-btn unelevated no-caps color='primary' icon='person_add' label='Cadastrar morador' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ form.id ? 'Editar Morador' : 'Novo Morador' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' @click='popup = false' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.nome' label='Nome *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o nome' ]" />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.apartamento' type='number' label='Apartamento *' lazy-rules :rules="[ (v) => Number(v) > 0 || 'Informe o apto' ]" />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.bloco' label='Bloco' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.telefone' label='Telefone' mask='(##) ##### - ####' unmasked-value />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.email' type='email' label='E-mail' />
              <q-select class='col-12 col-sm-6' outlined dense v-model='form.garagem' :options="['Sim', 'Não']" label='Garagem' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.vaga' label='Vaga' :disable="form.garagem === 'Não'" />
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
import { IMorador } from 'app/src-backend/interfaces/morador/morador-interface'
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificação } from 'src/utils/loading-notify-utils'
import { listarMoradoresService, salvarMoradorService, deletarMoradorService } from 'src/services/dominio/dominio-service'

export default defineComponent({
  name: 'moradores-page',

  setup () {
    const $q = useQuasar()
    const lista = ref<IMorador[]>([])
    const form = ref<IMorador>({} as IMorador)
    const busca = ref('')
    const carregando = ref(false)
    const salvando = ref(false)
    const popup = ref(false)

    const colunas: IColuna[] = [
      { name: 'nome', required: true, label: 'Nome', align: 'left', field: (r: IMorador) => r.nome, sortable: true },
      { name: 'unidade', label: 'Unidade', align: 'left', field: (r: IMorador) => `Apto ${r.apartamento}${r.bloco ? ` · Bl. ${r.bloco}` : ''}`, sortable: true },
      { name: 'telefone', label: 'Telefone', align: 'left', field: (r: IMorador) => r.telefone || '—' },
      { name: 'email', label: 'E-mail', align: 'left', field: (r: IMorador) => r.email || '—' },
      { name: 'vaga', label: 'Vaga', align: 'left', field: (r: IMorador) => r.vaga || '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: IMorador) => r.id }
    ]

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      if (!t) return lista.value
      return lista.value.filter((m) => [m.nome, String(m.apartamento), m.bloco, m.email, m.telefone].some((c) => (c || '').toLowerCase().includes(t)))
    })

    async function carregar () {
      carregando.value = true
      try {
        lista.value = await listarMoradoresService()
      } catch {
        exibirNotificação('Erro ao carregar moradores', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      form.value = { garagem: 'Não', observacao: '' } as IMorador
      popup.value = true
    }

    function editar (row: IMorador) {
      form.value = { ...row }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarMoradorService({ ...form.value })
        await carregar()
        popup.value = false
        exibirNotificação('Morador salvo com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar morador', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    function confirmarExclusao (row: IMorador) {
      $q.dialog({
        title: 'Excluir morador',
        message: `Deseja realmente excluir "${row.nome}"?`,
        cancel: { label: 'Cancelar', flat: true, noCaps: true },
        ok: { label: 'Excluir', color: 'negative', unelevated: true, noCaps: true },
        persistent: true
      }).onOk(async () => {
        try {
          await deletarMoradorService(Number(row.id))
          await carregar()
          exibirNotificação('Morador excluído com sucesso!', 'check_circle', 'positive')
        } catch {
          exibirNotificação('Erro ao excluir morador', 'error', 'negative')
        }
      })
    }

    onMounted(carregar)

    return { lista_filtrada, colunas, form, busca, carregando, salvando, popup, carregar, abrirNovo, editar, salvar, confirmarExclusao }
  }
})
</script>
