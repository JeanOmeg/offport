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
          :dense='$q.screen.lt.lg'
          :rows-per-page-options='[10, 25, 50]'
          rows-per-page-label='Registros por página'
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} moradores`'
        >
          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn flat round dense size='sm' color='secondary' icon='visibility' aria-label='Visualizar morador' @click='visualizarRegistro(props.row)'>
                <q-tooltip>Visualizar</q-tooltip>
              </q-btn>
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
                {{ busca ? 'Nenhum morador encontrado para a busca' : 'Nenhum morador cadastrado' }}
              </div>
              <q-btn v-if='busca' outline no-caps color='secondary' icon='filter_alt_off' label='Limpar busca' @click='busca = ""' />
              <q-btn v-else unelevated no-caps color='primary' icon='person_add' label='Cadastrar morador' @click='abrirNovo' />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='text-h6 text-weight-bold'>
            {{ visualizar ? 'Detalhes do Morador' : form.id ? 'Editar Morador' : 'Novo Morador' }}
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' :disable='salvando' @click='fecharModal' />
        </q-card-section>
        <q-separator />
        <q-form @submit='salvar' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.nome' label='Nome *' :readonly='visualizar' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o nome' ]" />
              <q-input class='col-12 col-sm-3' outlined dense v-model.number='form.apartamento' type='number' label='Apartamento *' :readonly='visualizar' lazy-rules :rules='[ regraInteiroPositivo(true, "Informe o apto") ]' />
              <q-input class='col-12 col-sm-3' outlined dense v-model='form.bloco' label='Bloco' :readonly='visualizar' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.telefone' label='Telefone' :mask='mascaraTelefoneDinamica(form.telefone)' unmasked-value :readonly='visualizar' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.email' type='email' label='E-mail' :readonly='visualizar' lazy-rules :rules='[ regraEmail(false) ]' />
              <q-select class='col-12 col-sm-6' outlined dense v-model='form.garagem' :options="['Sim', 'Não']" label='Garagem' :readonly='visualizar' />
              <q-input class='col-12 col-sm-6' outlined dense v-model='form.vaga' label='Vaga' :disable="form.garagem === 'Não'" :readonly='visualizar' />
              <q-input class='col-12' outlined dense type='textarea' autogrow v-model='form.observacao' label='Observações' :readonly='visualizar' />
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
import { computed, defineComponent, onMounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { IMorador } from 'app/src-backend/interfaces/morador/morador-interface'
import { IColuna } from 'src/interfaces/coluna-interface'
import { exibirNotificacao } from 'src/utils/loading-notify-utils'
import { listarMoradoresService, salvarMoradorService, deletarMoradorService } from 'src/services/dominio/dominio-service'
import { formatarTelefone, mascaraTelefoneDinamica, regraEmail, regraInteiroPositivo } from 'src/utils/validadores'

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
    const visualizar = ref(false)

    watch(
      () => form.value.garagem,
      (valor) => {
        if (valor === 'Não') {
          form.value.vaga = ''
        }
      }
    )

    const colunas: IColuna[] = [
      { name: 'nome', required: true, label: 'Nome', align: 'left', field: (r: IMorador) => r.nome, sortable: true },
      { name: 'unidade', label: 'Unidade', align: 'left', field: (r: IMorador) => `Apto ${r.apartamento}${r.bloco ? ` · Bl. ${r.bloco}` : ''}`, sortable: true },
      { name: 'telefone', label: 'Telefone', align: 'left', field: (r: IMorador) => formatarTelefone(r.telefone) },
      { name: 'email', label: 'E-mail', align: 'left', field: (r: IMorador) => r.email || '—' },
      { name: 'vaga', label: 'Vaga', align: 'left', field: (r: IMorador) => r.vaga || '—' },
      { name: 'acoes', label: 'Ações', align: 'right', field: (r: IMorador) => r.id }
    ]

    const lista_filtrada = computed(() => {
      const t = (busca.value || '').trim().toLowerCase()
      if (!t) return lista.value
      return lista.value.filter((m) => [m.nome, String(m.apartamento), m.bloco, m.email, m.telefone].some((c) => (c || '').toLowerCase().includes(t)))
    })

    function fecharModal () {
      popup.value = false
      visualizar.value = false
      form.value = {} as IMorador
    }

    async function carregar () {
      carregando.value = true
      try {
        lista.value = await listarMoradoresService()
      } catch {
        exibirNotificacao('Erro ao carregar moradores', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    function abrirNovo () {
      visualizar.value = false
      form.value = { garagem: 'Não', observacao: '' } as IMorador
      popup.value = true
    }

    function visualizarRegistro (row: IMorador) {
      visualizar.value = true
      form.value = { ...row }
      popup.value = true
    }

    function editar (row: IMorador) {
      visualizar.value = false
      form.value = { ...row }
      popup.value = true
    }

    async function salvar () {
      salvando.value = true
      try {
        await salvarMoradorService({ ...form.value })
        await carregar()
        fecharModal()
        exibirNotificacao('Morador salvo com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || 'Erro ao salvar morador', 'error', 'negative')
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
        carregando.value = true
        try {
          await deletarMoradorService(Number(row.id))
          await carregar()
          exibirNotificacao('Morador excluído com sucesso!', 'check_circle', 'positive')
        } catch (error: any) {
          exibirNotificacao(error?.response?.data?.erro || 'Erro ao excluir morador', 'error', 'negative')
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
      carregando,
      salvando,
      popup,
      visualizar,
      mascaraTelefoneDinamica,
      regraEmail,
      regraInteiroPositivo,
      fecharModal,
      carregar,
      abrirNovo,
      visualizarRegistro,
      editar,
      salvar,
      confirmarExclusao
    }
  }
})
</script>
