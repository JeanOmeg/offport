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

      <q-card flat class='offport-card q-pa-lg relative-position'>
        <div class='row items-center justify-between q-mb-md'>
          <div class='text-subtitle1 text-weight-bold'>
            Dados do Condomínio
          </div>
          <q-badge v-if='!is_sindico' color='blue-grey-5' label='Somente leitura' rounded />
        </div>

        <div v-if='!carregando && !condominio.id' class='text-center q-pa-lg text-grey-6'>
          <q-icon name='apartment' size='48px' color='grey-5' class='q-mb-sm' />
          <div class='text-subtitle1'>
            Nenhum cadastro de condomínio encontrado no banco de dados.
          </div>
        </div>

        <q-form v-else @submit='salvarCondominio'>
          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.nome' label='Nome do Condomínio *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o nome do condomínio' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.tipo' label='Tipo *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o tipo' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.endereco' label='Endereço *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o endereço' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.bairro' label='Bairro *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o bairro' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.cidade' label='Cidade *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe a cidade' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.estado' label='Estado *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o estado' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.telefone_condominio' label='Telefone *' :readonly='!is_sindico' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o telefone' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.email_condominio' type='email' label='E-mail *' :readonly='!is_sindico' lazy-rules :rules='[ regraEmail(true) ]' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.sindico' label='Síndico' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-4' outlined dense v-model.number='condominio.qtd_blocos_str' type='number' label='Qtd. Blocos *' :readonly='!is_sindico' lazy-rules :rules='[ regraInteiroPositivo(true, "Informe a qtd. de blocos") ]' />
            <q-input class='col-12 col-sm-4' outlined dense v-model.number='condominio.qtd_apartamento' type='number' label='Qtd. Apartamentos *' :readonly='!is_sindico' lazy-rules :rules='[ regraInteiroPositivo(true, "Informe a qtd. de apartamentos") ]' />
          </div>

          <q-separator class='q-my-lg' />

          <div class='text-subtitle1 text-weight-bold q-mb-md'>
            Contatos Administrativos e Garagem
          </div>

          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.telefone_sindico' label='Telefone do Síndico' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='condominio.email_sindico' type='email' label='E-mail do Síndico' :readonly='!is_sindico' lazy-rules :rules='[ regraEmail(false) ]' />
            <q-select class='col-12 col-sm-6' outlined dense v-model='condominio.garagem' :options="['Sim', 'Não']" label='Possui Garagem?' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-6' outlined dense v-model.number='condominio.qtd_vaga' type='number' label='Qtd. Vagas de Garagem' :readonly='!is_sindico' lazy-rules :rules='[ regraInteiroPositivo(false) ]' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.administradora' label='Administradora' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.telefone_administradora' label='Telefone Administradora' :readonly='!is_sindico' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='condominio.email_administradora' type='email' label='E-mail Administradora' :readonly='!is_sindico' lazy-rules :rules='[ regraEmail(false) ]' />
            <q-input class='col-12' outlined dense type='textarea' autogrow v-model='condominio.observacao' label='Observações' :readonly='!is_sindico' />
          </div>

          <div v-if='is_sindico' class='row justify-end q-mt-md'>
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar dados do condomínio' type='submit' :loading='salvando_cond' :disable='carregando || !condominio.id' />
          </div>
        </q-form>
        <q-inner-loading :showing='carregando' />
      </q-card>
    </div>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { LocalStorage } from 'quasar'
import { ICondominio } from 'app/src-backend/interfaces/condominio/condominio-interface'
import { carregarCondominioService, salvarCondominioService } from 'src/services/dominio/dominio-service'
import { exibirNotificacao } from 'src/utils/loading-notify-utils'
import { ETipoUsuario } from 'src/enum/tipo-usuario-enum'
import { regraEmail, regraInteiroPositivo } from 'src/utils/validadores'

export default defineComponent({
  name: 'condominio-page',

  setup () {
    const is_sindico = Number(LocalStorage.getItem('id_tipo_usuario')) === ETipoUsuario.sindico
    const condominio = ref<any>({})
    const carregando = ref(false)
    const salvando_cond = ref(false)

    async function carregar () {
      carregando.value = true
      try {
        const dados = await carregarCondominioService()
        if (dados) {
          condominio.value = { ...dados, qtd_blocos_str: dados.qtd_bloco }
        }
      } catch {
        exibirNotificacao('Erro ao carregar dados do condomínio', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    async function salvarCondominio () {
      if (!condominio.value?.id) return
      salvando_cond.value = true
      try {
        const payload: ICondominio = {
          ...condominio.value,
          qtd_bloco: condominio.value.qtd_blocos_str ? Number(condominio.value.qtd_blocos_str) : null
        }
        await salvarCondominioService(payload)
        exibirNotificacao('Dados do condomínio atualizados!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || 'Erro ao salvar condomínio', 'error', 'negative')
      } finally {
        salvando_cond.value = false
      }
    }

    onMounted(carregar)

    return { is_sindico, condominio, carregando, salvando_cond, regraEmail, regraInteiroPositivo, salvarCondominio }
  }
})
</script>
