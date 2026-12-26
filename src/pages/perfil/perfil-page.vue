<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1100px; margin: 0 auto;'>
      <div>
        <div class='text-h5 text-weight-bold'>
          Meu Perfil
        </div>
        <div class='text-body2 text-grey-6'>
          Atualize seus dados cadastrais e sua senha de acesso.
        </div>
      </div>

      <q-card flat class='offport-card q-pa-lg relative-position'>
        <div class='text-subtitle1 text-weight-bold q-mb-md'>
          Dados Pessoais
        </div>
        <q-form @submit='salvarPerfil'>
          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.nome' label='Nome *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe seu nome' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.login' label='Login' readonly />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.email' type='email' label='E-mail *' lazy-rules :rules='[ regraEmail(true) ]' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.telefone' label='Telefone *' :mask='mascaraTelefoneDinamica(perfil.telefone)' unmasked-value lazy-rules :rules="[ (v) => (v && v.length >= 10) || 'Informe um telefone válido' ]" />
            <q-input class='col-12 col-sm-4' outlined dense v-model='perfil.endereco' label='Endereço *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o endereço' ]" />
            <q-input class='col-12 col-sm-4' outlined dense v-model='perfil.bairro' label='Bairro *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o bairro' ]" />
            <q-input class='col-12 col-sm-4' outlined dense v-model='perfil.cidade' label='Cidade *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe a cidade' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.funcao' label='Função' readonly />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.turno' label='Turno *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe o turno' ]" />
            <q-input class='col-12' outlined dense type='textarea' autogrow v-model='perfil.observacao' label='Observações' />
          </div>
          <div class='row justify-end q-mt-md'>
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar perfil' type='submit' :loading='salvando' :disable='carregando' />
          </div>
        </q-form>
        <q-inner-loading :showing='carregando' />
      </q-card>

      <q-card flat class='offport-card q-pa-lg'>
        <div class='text-subtitle1 text-weight-bold q-mb-md'>
          Alterar minha senha
        </div>
        <q-form @submit='alterarSenha'>
          <div class='row q-col-gutter-md'>
            <q-input
              class='col-12 col-sm-4'
              outlined
              dense
              v-model='senha_form.atual'
              :type='mostrar_senha_atual ? "text" : "password"'
              label='Senha atual *'
              lazy-rules
              :rules="[ (v) => Boolean(v) || 'Informe a senha atual' ]"
            >
              <template #append>
                <q-btn
                  flat
                  round
                  dense
                  size='sm'
                  :icon='mostrar_senha_atual ? "visibility_off" : "visibility"'
                  :aria-label='mostrar_senha_atual ? "Ocultar senha atual" : "Mostrar senha atual"'
                  @click='mostrar_senha_atual = !mostrar_senha_atual'
                />
              </template>
            </q-input>
            <q-input
              class='col-12 col-sm-4'
              outlined
              dense
              v-model='senha_form.nova'
              :type='mostrar_nova_senha ? "text" : "password"'
              label='Nova senha *'
              lazy-rules
              :rules='[ regraSenhaMinima(6, true) ]'
            >
              <template #append>
                <q-btn
                  flat
                  round
                  dense
                  size='sm'
                  :icon='mostrar_nova_senha ? "visibility_off" : "visibility"'
                  :aria-label='mostrar_nova_senha ? "Ocultar nova senha" : "Mostrar nova senha"'
                  @click='mostrar_nova_senha = !mostrar_nova_senha'
                />
              </template>
            </q-input>
            <q-input
              class='col-12 col-sm-4'
              outlined
              dense
              v-model='senha_form.confirmacao'
              :type='mostrar_nova_senha ? "text" : "password"'
              label='Confirmar nova senha *'
              lazy-rules
              :rules="[ (v) => v === senha_form.nova || 'As senhas não conferem' ]"
            />
          </div>
          <div class='row justify-end q-mt-md'>
            <q-btn unelevated no-caps color='secondary' icon='lock_reset' label='Atualizar senha' type='submit' :loading='salvando_senha' />
          </div>
        </q-form>
      </q-card>
    </div>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { LocalStorage } from 'quasar'
import { carregarPerfilService, salvarPerfilService } from 'src/services/dominio/modulos-service'
import { alterarSenhaService } from 'src/services/usuarios/usuario-service'
import { exibirNotificacao } from 'src/utils/loading-notify-utils'
import { sincronizarSessao } from 'src/utils/use-sessao'
import { mascaraTelefoneDinamica, regraEmail, regraSenhaMinima } from 'src/utils/validadores'

export default defineComponent({
  name: 'perfil-page',
  setup () {
    const perfil = ref<any>({})
    const carregando = ref(false)
    const salvando = ref(false)
    const salvando_senha = ref(false)
    const mostrar_senha_atual = ref(false)
    const mostrar_nova_senha = ref(false)
    const senha_form = ref({ atual: '', nova: '', confirmacao: '' })

    async function carregar () {
      carregando.value = true
      try {
        perfil.value = await carregarPerfilService()
      } catch {
        exibirNotificacao('Erro ao carregar perfil', 'error', 'negative')
      } finally {
        carregando.value = false
      }
    }

    async function salvarPerfil () {
      salvando.value = true
      try {
        const payload = {
          nome: perfil.value.nome,
          email: perfil.value.email,
          telefone: perfil.value.telefone,
          endereco: perfil.value.endereco,
          bairro: perfil.value.bairro,
          cidade: perfil.value.cidade,
          turno: perfil.value.turno,
          observacao: perfil.value.observacao
        }
        const atualizado = await salvarPerfilService(payload)
        perfil.value = atualizado
        if (atualizado?.nome) {
          LocalStorage.set('nome', atualizado.nome)
          sincronizarSessao()
        }
        exibirNotificacao('Perfil atualizado com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || 'Erro ao atualizar perfil', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    async function alterarSenha () {
      salvando_senha.value = true
      try {
        const resp = await alterarSenhaService(senha_form.value.atual, senha_form.value.nova)
        if (resp?.token) {
          LocalStorage.set('token', resp.token)
        }
        senha_form.value = { atual: '', nova: '', confirmacao: '' }
        exibirNotificacao('Senha alterada com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificacao(error?.response?.data?.erro || 'Erro ao alterar senha', 'error', 'negative')
      } finally {
        salvando_senha.value = false
      }
    }

    onMounted(carregar)
    return {
      perfil,
      carregando,
      salvando,
      salvando_senha,
      mostrar_senha_atual,
      mostrar_nova_senha,
      senha_form,
      mascaraTelefoneDinamica,
      regraEmail,
      regraSenhaMinima,
      salvarPerfil,
      alterarSenha
    }
  }
})
</script>
