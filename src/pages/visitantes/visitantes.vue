<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <!-- Cabeçalho da página -->
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Visitantes
          </div>
          <div class='text-body2 text-grey-6'>
            Gerencie entradas, saídas e autorizações da portaria.
          </div>
        </div>

        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn
            outline
            no-caps
            color='secondary'
            icon='refresh'
            label='Atualizar'
            :loading='carregando_tabela'
            @click='listarTodosVisitantes'
          />
          <q-btn
            unelevated
            no-caps
            color='primary'
            icon='person_add'
            label='Novo Visitante'
            @click='abrirNovoVisitante'
          >
            <q-tooltip>Atalho: Ctrl + N</q-tooltip>
          </q-btn>
        </div>
      </div>

      <!-- KPIs rápidos da portaria -->
      <div class='row q-col-gutter-md'>
        <div class='col-12 col-sm-4'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Total listado
                </div>
                <div class='text-h4 text-weight-bold q-mt-xs'>
                  {{ visitantes_filtrados.length }}
                </div>
              </div>
              <q-avatar color='blue-1' text-color='primary' icon='groups' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-4'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  No condomínio
                </div>
                <div class='text-h4 text-weight-bold text-positive q-mt-xs'>
                  {{ total_presentes }}
                </div>
              </div>
              <q-avatar color='green-1' text-color='positive' icon='how_to_reg' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-4'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Saídas registradas
                </div>
                <div class='text-h4 text-weight-bold text-secondary q-mt-xs'>
                  {{ total_saidas }}
                </div>
              </div>
              <q-avatar color='light-blue-1' text-color='secondary' icon='logout' size='46px' />
            </div>
          </q-card>
        </div>
      </div>

      <!-- Barra de busca rápida + filtros avançados -->
      <q-card flat class='offport-card q-pa-md'>
        <div class='row items-center q-col-gutter-sm'>
          <div class='col-12 col-md-6'>
            <q-input
              ref='input_busca_rapida'
              v-model='busca_rapida'
              outlined
              dense
              clearable
              placeholder='Busca rápida por nome, documento, apto, bloco ou morador... (Ctrl + K)'
            >
              <template #prepend>
                <q-icon name='search' color='secondary' />
              </template>
            </q-input>
          </div>

          <div class='col-12 col-md-6 row items-center justify-md-end q-gutter-sm'>
            <q-btn-toggle
              v-model='filtro_status'
              no-caps
              unelevated
              dense
              toggle-color='primary'
              :options="[
                { label: 'Todos', value: 'todos' },
                { label: 'No condomínio', value: 'presentes' },
                { label: 'Saíram', value: 'sairam' }
              ]"
            />
            <q-btn
              flat
              no-caps
              color='secondary'
              :icon='mostrar_filtros ? "expand_less" : "tune"'
              label='Filtros avançados'
              @click='mostrar_filtros = !mostrar_filtros'
            />
          </div>
        </div>

        <q-slide-transition>
          <div v-show='mostrar_filtros' class='q-pt-md'>
            <q-separator class='q-mb-md' />
            <q-form @submit='filtrarVisitante(filtro_visitante)'>
              <div class='row q-col-gutter-sm'>
                <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='filtro_visitante.nome' type='text' label='Nome' clearable />
                <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='filtro_visitante.apartamento' type='number' label='Apartamento' clearable />
                <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='filtro_visitante.bloco' type='text' label='Bloco' clearable />
                <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='filtro_visitante.data_entrada' type='datetime-local' stack-label label='Data de Entrada' clearable />
                <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='filtro_visitante.data_saida' type='datetime-local' stack-label label='Data de Saída' clearable />
                <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='filtro_visitante.contato' type='text' :mask='mascaraTelefoneDinamica(filtro_visitante.contato)' unmasked-value label='Telefone' clearable />
              </div>

              <div class='row justify-end q-gutter-sm q-mt-sm'>
                <q-btn flat no-caps :color='$q.dark.isActive ? "grey-4" : "grey-7"' icon='filter_alt_off' label='Limpar filtros' @click='limparFiltros' />
                <q-btn unelevated no-caps color='primary' icon='search' label='Pesquisar' type='submit' :loading='carregando_tabela' />
              </div>
            </q-form>
          </div>
        </q-slide-transition>

        <!-- Chips de filtros ativos -->
        <div v-if='tem_filtros_ativos' class='row items-center q-gutter-xs q-mt-sm'>
          <span class='text-caption text-grey-6 q-mr-xs'>Filtros ativos:</span>
          <q-chip
            v-if='busca_rapida'
            dense
            removable
            color='secondary'
            text-color='white'
            @remove='busca_rapida = ""'
          >
            Busca: {{ busca_rapida }}
          </q-chip>
          <q-chip
            v-if='filtro_status !== "todos"'
            dense
            removable
            color='primary'
            text-color='white'
            @remove='filtro_status = "todos"'
          >
            Status: {{ filtro_status === 'presentes' ? 'No condomínio' : 'Saíram' }}
          </q-chip>
          <q-chip
            v-for='(valor, chave) in filtros_avancados_ativos'
            :key='chave'
            dense
            removable
            color='blue-grey-7'
            text-color='white'
            @remove='removerFiltroAvancado(chave)'
          >
            {{ chave }}: {{ valor }}
          </q-chip>
        </div>
      </q-card>

      <!-- Tabela de Visitantes -->
      <q-card flat class='offport-card overflow-hidden'>
        <q-table
          flat
          class='offport-table'
          :rows='visitantes_filtrados'
          :columns='colunas_visitantes'
          row-key='id'
          :loading='carregando_tabela'
          :dense='$q.screen.lt.lg'
          :pagination='paginacao_inicial'
          :rows-per-page-options='[10, 25, 50]'
          rows-per-page-label='Registros por página'
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} visitantes`'
        >
          <template #body-cell-status='props'>
            <q-td :props='props'>
              <q-badge
                :color='props.row.data_saida ? "blue-grey-5" : "positive"'
                :label='props.row.data_saida ? "Saiu" : "No condomínio"'
                rounded
                class='q-px-sm q-py-xs'
              />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn
                v-if='!props.row.data_saida'
                flat
                round
                dense
                size='sm'
                color='positive'
                icon='logout'
                aria-label='Registrar saída do visitante'
                @click.stop='registrarSaida(props.row)'
              >
                <q-tooltip>Registrar saída agora</q-tooltip>
              </q-btn>

              <q-btn
                flat
                round
                dense
                size='sm'
                color='secondary'
                icon='visibility'
                aria-label='Visualizar visitante'
                @click.stop='visualizarVisitante(props.row)'
              >
                <q-tooltip>Visualizar</q-tooltip>
              </q-btn>

              <q-btn
                flat
                round
                dense
                size='sm'
                :color='$q.dark.isActive ? "light-blue-3" : "primary"'
                icon='edit'
                aria-label='Editar visitante'
                @click.stop='editarVisitante(props.row)'
              >
                <q-tooltip>Editar</q-tooltip>
              </q-btn>

              <q-btn
                flat
                round
                dense
                size='sm'
                color='negative'
                icon='delete'
                aria-label='Excluir visitante'
                @click.stop='confirmarExclusao(props.row)'
              >
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='person_search' size='52px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium'>
                Nenhum visitante encontrado
              </div>
              <div class='text-body2 text-grey-6 q-mb-md'>
                {{ tem_filtros_ativos ? 'Tente ajustar ou limpar os filtros ativos.' : 'Cadastre o primeiro visitante para começar o controle da portaria.' }}
              </div>
              <q-btn
                v-if='tem_filtros_ativos'
                outline
                no-caps
                color='secondary'
                icon='filter_alt_off'
                label='Limpar filtros'
                @click='limparFiltros'
              />
              <q-btn
                v-else
                unelevated
                no-caps
                color='primary'
                icon='person_add'
                label='Cadastrar visitante'
                @click='abrirNovoVisitante'
              />
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <!-- Modal de Cadastro / Edição / Visualização -->
    <q-dialog v-model='popup_visitante' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='row items-center q-gutter-sm'>
            <q-avatar
              :color='visualizar ? "secondary" : "primary"'
              text-color='white'
              :icon='visualizar ? "visibility" : visitante_cadastro.id ? "edit" : "person_add"'
              size='36px'
            />
            <div>
              <div class='text-h6 text-weight-bold'>
                {{ visualizar ? 'Detalhes do Visitante' : visitante_cadastro.id ? 'Editar Visitante' : 'Novo Visitante' }}
              </div>
              <div class='text-caption text-grey-6'>
                {{ visualizar ? 'Modo somente leitura' : 'Campos marcados com * são obrigatórios' }}
              </div>
            </div>
          </div>

          <q-btn
            flat
            round
            dense
            icon='close'
            aria-label='Fechar modal'
            @click='fecharModal'
          >
            <q-tooltip>Fechar</q-tooltip>
          </q-btn>
        </q-card-section>

        <q-separator />

        <q-form @submit='salvarVisitante(visitante_cadastro)' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.nome'
                type='text'
                label='Nome *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe o nome do visitante' ]"
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.documento'
                type='text'
                label='Documento (RG/CPF) *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe o documento' ]"
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.contato'
                type='text'
                label='Telefone *'
                :mask='mascaraTelefoneDinamica(visitante_cadastro.contato)'
                unmasked-value
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.length >= 10) || 'Informe um telefone válido' ]"
              />

              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model.number='visitante_cadastro.apartamento'
                type='number'
                label='Apartamento'
                lazy-rules
                :readonly='visualizar'
                :rules='[ regraInteiroPositivo(false) ]'
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.bloco'
                type='text'
                label='Bloco'
                :readonly='visualizar'
              />
              <q-select
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.garagem'
                :options='opcoes_garagem'
                label='Usa garagem?'
                :readonly='visualizar'
              />

              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.morador'
                type='text'
                label='Autorizado por (Morador) *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe quem autorizou a entrada' ]"
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.controlador'
                type='text'
                label='Controlador Responsável *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe o controlador responsável' ]"
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='visitante_cadastro.vaga'
                type='text'
                label='Vaga'
                :disable="visitante_cadastro.garagem === 'Não'"
                :readonly='visualizar'
              />

              <q-input
                class='col-12 col-sm-6'
                outlined
                dense
                stack-label
                v-model='visitante_cadastro.data_entrada'
                type='datetime-local'
                label='Data de Entrada *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => Boolean(val) || 'Informe a data e hora de entrada' ]"
              />
              <q-input
                class='col-12 col-sm-6'
                outlined
                dense
                stack-label
                v-model='visitante_cadastro.data_saida'
                type='datetime-local'
                label='Data de Saída'
                clearable
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (!val || !visitante_cadastro.data_entrada || val >= visitante_cadastro.data_entrada) || 'Saída deve ser posterior à entrada' ]"
              />

              <q-input
                class='col-12'
                outlined
                dense
                type='textarea'
                autogrow
                v-model='visitante_cadastro.observacao'
                label='Observações'
                placeholder='Ex.: placa do veículo, acompanhantes ou recados da portaria...'
                :readonly='visualizar'
              />
            </div>
          </q-card-section>

          <q-separator />

          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <template v-if='visualizar'>
              <q-btn flat no-caps :color='$q.dark.isActive ? "grey-4" : "grey-7"' label='Fechar' @click='fecharModal' />
              <q-btn
                unelevated
                no-caps
                color='primary'
                icon='edit'
                label='Editar'
                @click='visualizar = false'
              />
            </template>
            <template v-else>
              <q-btn flat no-caps :color='$q.dark.isActive ? "grey-4" : "grey-7"' label='Cancelar' :disable='salvando' @click='fecharModal' />
              <q-btn
                unelevated
                no-caps
                color='primary'
                icon='save'
                label='Salvar'
                type='submit'
                :loading='salvando'
              />
            </template>
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script lang="ts">
import visitantes from 'src/pages/visitantes/visitantes'
export default visitantes
</script>
