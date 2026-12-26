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

      <q-card flat class='offport-card q-pa-lg'>
        <div class='text-subtitle1 text-weight-bold q-mb-md'>
          Dados Pessoais
        </div>
        <q-form @submit='salvarPerfil'>
          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.nome' label='Nome *' lazy-rules :rules="[ (v) => (v && v.trim().length > 0) || 'Informe seu nome' ]" />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.login' label='Login' readonly />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.email' type='email' label='E-mail' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.telefone' label='Telefone' mask='(##) ##### - ####' unmasked-value />
            <q-input class='col-12 col-sm-4' outlined dense v-model='perfil.endereco' label='Endereço' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='perfil.bairro' label='Bairro' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='perfil.cidade' label='Cidade' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.funcao' label='Função' readonly />
            <q-input class='col-12 col-sm-6' outlined dense v-model='perfil.turno' label='Turno' />
          </div>
          <div class='row justify-end q-mt-md'>
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar perfil' type='submit' :loading='salvando' />
          </div>
        </q-form>
      </q-card>

      <q-card flat class='offport-card q-pa-lg'>
        <div class='text-subtitle1 text-weight-bold q-mb-md'>
          Alterar minha senha
        </div>
        <q-form @submit='alterarSenha'>
          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-4' outlined dense v-model='senha_form.atual' type='password' label='Senha atual *' lazy-rules :rules="[ (v) => Boolean(v) || 'Informe a senha atual' ]" />
            <q-input class='col-12 col-sm-4' outlined dense v-model='senha_form.nova' type='password' label='Nova senha *' lazy-rules :rules="[ (v) => (v && v.length >= 4) || 'Mínimo 4 caracteres' ]" />
            <q-input class='col-12 col-sm-4' outlined dense v-model='senha_form.confirmacao' type='password' label='Confirmar nova senha *' lazy-rules :rules="[ (v) => v === senha_form.nova || 'As senhas não conferem' ]" />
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
import { exibirNotificação } from 'src/utils/loading-notify-utils'

export default defineComponent({
  name: 'perfil-page',
  setup () {
    const perfil = ref<any>({})
    const salvando = ref(false)
    const salvando_senha = ref(false)
    const senha_form = ref({ atual: '', nova: '', confirmacao: '' })

    async function carregar () {
      try {
        perfil.value = await carregarPerfilService()
      } catch {
        exibirNotificação('Erro ao carregar perfil', 'error', 'negative')
      }
    }

    async function salvarPerfil () {
      salvando.value = true
      try {
        const atualizado = await salvarPerfilService(perfil.value)
        perfil.value = atualizado
        if (atualizado?.nome) {
          LocalStorage.set('nome', atualizado.nome)
        }
        exibirNotificação('Perfil atualizado com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao atualizar perfil', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    async function alterarSenha () {
      salvando_senha.value = true
      try {
        await alterarSenhaService(senha_form.value.atual, senha_form.value.nova)
        senha_form.value = { atual: '', nova: '', confirmacao: '' }
        exibirNotificação('Senha alterada com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao alterar senha', 'error', 'negative')
      } finally {
        salvando_senha.value = false
      }
    }

    onMounted(carregar)
    return { perfil, salvando, salvando_senha, senha_form, salvarPerfil, alterarSenha }
  }
})
</script>
