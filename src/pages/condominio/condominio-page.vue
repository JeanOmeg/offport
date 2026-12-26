<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1200px; margin: 0 auto;'>
      <div>
        <div class='text-h5 text-weight-bold'>
          Condomínio
        </div>
        <div class='text-body2 text-grey-6'>
          Informações gerais, endereço e contatos administrativos do condomínio.
        </div>
      </div>

      <q-card flat class='offport-card q-pa-lg'>
        <div class='row items-center justify-between q-mb-md'>
          <div class='text-subtitle1 text-weight-bold'>
            Dados do Condomínio
          </div>
          <q-badge v-if='!is_sindico' color='blue-grey-5' label='Somente leitura' rounded />
        </div>

        <q-form @submit='salvarCondominio'>
          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.nome' label='Nome do Condomínio' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.tipo' label='Tipo' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.endereco' label='Endereço' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.bairro' label='Bairro' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.cidade' label='Cidade' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.estado' label='Estado' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.telefone_condominio' label='Telefone' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.email_condominio' label='E-mail' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.sindico' label='Síndico' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.qtd_blocos_str' type='number' label='Qtd. Blocos' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.qtd_apartamento' type='number' label='Qtd. Apartamentos' :readonly='!is_sindico' />
            <q-input class='col-12' outlined dense type='textarea' autogrow v-model='condominio.observacao' label='Observações' :readonly='!is_sindico' />
          </div>

          <div v-if='is_sindico' class='row justify-end q-mt-md'>
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar dados do condomínio' type='submit' :loading='salvando_cond' />
          </div>
        </q-form>
      </q-card>
    </div>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { LocalStorage } from 'quasar'
import { ICondominio } from 'app/src-backend/interfaces/condominio/condominio-interface'
import { carregarCondominioService, salvarCondominioService } from 'src/services/dominio/dominio-service'
import { exibirNotificação } from 'src/utils/loading-notify-utils'
import { ETipoUsuario } from 'src/enum/tipo-usuario-enum'

export default defineComponent({
  name: 'condominio-page',

  setup () {
    const is_sindico = Number(LocalStorage.getItem('id_tipo_usuario')) === ETipoUsuario.sindico
    const condominio = ref<any>({})
    const salvando_cond = ref(false)

    async function carregar () {
      try {
        const dados = await carregarCondominioService()
        if (dados) {
          condominio.value = { ...dados, qtd_blocos_str: dados.qtd_bloco }
        }
      } catch {
        exibirNotificação('Erro ao carregar dados do condomínio', 'error', 'negative')
      }
    }

    async function salvarCondominio () {
      salvando_cond.value = true
      try {
        const payload: ICondominio = {
          ...condominio.value,
          qtd_bloco: condominio.value.qtd_blocos_str ? Number(condominio.value.qtd_blocos_str) : null
        }
        await salvarCondominioService(payload)
        exibirNotificação('Dados do condomínio atualizados!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar condomínio', 'error', 'negative')
      } finally {
        salvando_cond.value = false
      }
    }

    onMounted(carregar)

    return { is_sindico, condominio, salvando_cond, salvarCondominio }
  }
})
</script>
