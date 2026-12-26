<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Painel da Portaria
          </div>
          <div class='text-body2 text-grey-6'>
            Visão geral em tempo real do condomínio.
          </div>
        </div>
        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn outline no-caps color='secondary' icon='refresh' label='Atualizar' :loading='carregando' @click='carregarResumo' />
          <q-btn unelevated no-caps color='primary' icon='person_add' label='Ir para Visitantes' to='/visitantes' />
        </div>
      </div>

      <div class='row q-col-gutter-md'>
        <div class='col-12 col-sm-6 col-lg-3'>
          <q-card flat class='offport-kpi-card full-height q-pa-md cursor-pointer' @click='$router.push("/visitantes")'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Visitantes presentes
                </div>
                <div class='text-h4 text-weight-bold text-positive q-mt-xs'>
                  {{ resumo.visitantes_presentes }}
                </div>
                <div class='text-caption text-grey-6'>
                  de {{ resumo.total_visitantes }} cadastrados
                </div>
              </div>
              <q-avatar color='green-1' text-color='positive' icon='how_to_reg' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-6 col-lg-3'>
          <q-card flat class='offport-kpi-card full-height q-pa-md cursor-pointer' @click='$router.push("/prestadores")'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Prestadores ativos
                </div>
                <div class='text-h4 text-weight-bold text-warning q-mt-xs'>
                  {{ resumo.prestadores_ativos }}
                </div>
                <div class='text-caption text-grey-6'>
                  de {{ resumo.total_prestadores }} registros
                </div>
              </div>
              <q-avatar color='orange-1' text-color='warning' icon='engineering' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-6 col-lg-3'>
          <q-card flat class='offport-kpi-card full-height q-pa-md cursor-pointer' @click='$router.push("/moradores")'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Moradores
                </div>
                <div class='text-h4 text-weight-bold text-secondary q-mt-xs'>
                  {{ resumo.total_moradores }}
                </div>
                <div class='text-caption text-grey-6'>
                  unidades cadastradas
                </div>
              </div>
              <q-avatar color='light-blue-1' text-color='secondary' icon='groups' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-6 col-lg-3'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Equipe da portaria
                </div>
                <div class='text-h4 text-weight-bold q-mt-xs'>
                  {{ resumo.total_usuarios }}
                </div>
                <div class='text-caption text-grey-6'>
                  usuários ativos
                </div>
              </div>
              <q-avatar color='blue-1' text-color='primary' icon='manage_accounts' size='46px' />
            </div>
          </q-card>
        </div>
      </div>

      <div class='row q-col-gutter-md'>
        <div class='col-12 col-lg-7'>
          <q-card flat class='offport-card q-pa-md full-height'>
            <div class='row items-center justify-between q-mb-sm'>
              <div class='text-subtitle1 text-weight-bold'>
                Últimos visitantes
              </div>
              <q-btn flat dense no-caps color='secondary' label='Ver todos' to='/visitantes' icon-right='arrow_forward' />
            </div>
            <q-list separator>
              <q-item v-for='v in resumo.ultimos_visitantes' :key='v.id' class='q-px-xs'>
                <q-item-section avatar>
                  <q-avatar size='34px' :color='v.data_saida ? "blue-grey-5" : "positive"' text-color='white' icon='person' />
                </q-item-section>
                <q-item-section>
                  <q-item-label class='text-weight-medium'>
                    {{ v.nome }}
                  </q-item-label>
                  <q-item-label caption>
                    Apto {{ v.apartamento || '—' }} · Bl. {{ v.bloco || '—' }} · Autorizado por {{ v.morador }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-badge :color='v.data_saida ? "blue-grey-5" : "positive"' :label='v.data_saida ? "Saiu" : "No condomínio"' rounded />
                </q-item-section>
              </q-item>
              <q-item v-if='resumo.ultimos_visitantes.length === 0'>
                <q-item-section class='text-grey-6 text-center q-py-md'>
                  Nenhum visitante registrado ainda.
                </q-item-section>
              </q-item>
            </q-list>
          </q-card>
        </div>

        <div class='col-12 col-lg-5'>
          <q-card flat class='offport-card q-pa-md full-height'>
            <div class='row items-center justify-between q-mb-sm'>
              <div class='text-subtitle1 text-weight-bold'>
                Acesso rápido
              </div>
            </div>
            <div class='column q-gutter-sm'>
              <q-btn outline no-caps align='left' color='secondary' icon='escalator_warning' label='Controle de Visitantes' to='/visitantes' class='q-py-sm' />
              <q-btn outline no-caps align='left' color='secondary' icon='engineering' label='Prestadores de Serviço' to='/prestadores' class='q-py-sm' />
              <q-btn outline no-caps align='left' color='secondary' icon='groups' label='Cadastro de Moradores' to='/moradores' class='q-py-sm' />
              <q-btn outline no-caps align='left' color='secondary' icon='apartment' label='Dados do Condomínio' to='/condominio' class='q-py-sm' />
            </div>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { carregarDashboardService, IDashboardResumo } from 'src/services/dominio/dominio-service'
import { exibirNotificação } from 'src/utils/loading-notify-utils'

export default defineComponent({
  name: 'dashboard-page',

  setup () {
    const carregando = ref(false)
    const resumo = ref<IDashboardResumo>({
      total_visitantes: 0,
      visitantes_presentes: 0,
      total_moradores: 0,
      total_prestadores: 0,
      prestadores_ativos: 0,
      total_usuarios: 0,
      ultimos_visitantes: [],
      ultimos_prestadores: []
    })

    async function carregarResumo () {
      carregando.value = true
      try {
        resumo.value = await carregarDashboardService()
      } catch {
        exibirNotificação('Erro ao carregar resumo da portaria', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    onMounted(carregarResumo)

    return {
      carregando,
      resumo,
      carregarResumo
    }
  }
})
</script>
