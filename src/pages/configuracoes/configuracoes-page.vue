<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1100px; margin: 0 auto;'>
      <div>
        <div class='text-h5 text-weight-bold'>
          Configurações do Sistema
        </div>
        <div class='text-body2 text-grey-6'>
          Preferências operacionais da portaria, backup local e envio de backup por e-mail (SMTP).
        </div>
      </div>

      <q-card flat class='offport-card q-pa-lg'>
        <div class='text-subtitle1 text-weight-bold q-mb-md'>
          Parâmetros da Portaria
        </div>
        <q-form @submit='salvar'>
          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='config.nome_portaria' label='Nome da Portaria' />
            <q-input class='col-12 col-sm-6' outlined dense v-model='config.tempo_alerta_horas' type='number' label='Tempo de alerta de permanência (horas)' />
            <q-input class='col-12' outlined dense v-model='config.areas_comuns' label='Áreas comuns disponíveis para reserva (separadas por vírgula)' />
            <div class='col-12 col-sm-6'>
              <q-toggle v-model='config.exigir_documento_visitante' label='Exigir documento no cadastro de visitante' color='primary' />
            </div>
            <q-select class='col-12 col-sm-6' outlined dense v-model='config.tema_padrao' :options="['claro', 'escuro']" label='Tema padrão sugerido' />
          </div>

          <q-separator class='q-my-lg' />

          <div class='text-subtitle1 text-weight-bold q-mb-xs'>
            Envio de Backup por E-mail (SMTP)
          </div>
          <div class='text-body2 text-grey-6 q-mb-md'>
            Opcional: configure um servidor SMTP (ex.: Gmail com Senha de App) para enviar o backup em anexo direto para o e-mail do síndico quando houver conexão com a internet.
          </div>

          <div class='row q-col-gutter-md'>
            <q-input class='col-12 col-sm-6' outlined dense v-model='config.email_backup_destino' type='email' label='E-mail do Síndico (destino do backup)' placeholder='sindico@condominio.com' />
            <q-input class='col-12 col-sm-4' outlined dense v-model='config.smtp_host' label='Servidor SMTP' placeholder='smtp.gmail.com' />
            <q-input class='col-12 col-sm-2' outlined dense v-model='config.smtp_port' type='number' label='Porta' placeholder='587' />
            <q-input class='col-12 col-sm-5' outlined dense v-model='config.smtp_user' label='Usuário / E-mail remetente' placeholder='portaria@gmail.com' />
            <q-input
              class='col-12 col-sm-5'
              outlined
              dense
              v-model='config.smtp_pass'
              :type='mostrar_smtp_pass ? "text" : "password"'
              :label='config.smtp_pass_configurada ? "Senha SMTP (já configurada — digite para alterar)" : "Senha SMTP / Senha de App"'
            >
              <template #append>
                <q-icon :name='mostrar_smtp_pass ? "visibility_off" : "visibility"' class='cursor-pointer' @click='mostrar_smtp_pass = !mostrar_smtp_pass' />
              </template>
            </q-input>
            <div class='col-12 col-sm-2 flex items-center'>
              <q-toggle v-model='config.smtp_secure' label='SSL/TLS' color='primary' />
            </div>
          </div>

          <div class='row justify-end q-mt-md'>
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar configurações' type='submit' :loading='salvando' />
          </div>
        </q-form>
      </q-card>

      <q-card flat class='offport-card q-pa-lg'>
        <div class='row items-center justify-between q-col-gutter-md'>
          <div class='col-12 col-sm'>
            <div class='text-subtitle1 text-weight-bold'>
              Backup Local e Envio por E-mail
            </div>
            <div class='text-body2 text-grey-6'>
              Exporte, restaure ou envie por e-mail o backup JSON com todos os dados de portaria. Usuários e logins são preservados na restauração.
            </div>
          </div>
          <div class='col-12 col-sm-auto row q-gutter-sm'>
            <input
              ref='input_backup'
              type='file'
              accept='application/json,.json'
              style='display: none;'
              @change='aoSelecionarBackup'
            >
            <q-btn outline no-caps color='secondary' icon='download' label='Exportar backup' :loading='exportando' @click='baixarBackup' />
            <q-btn unelevated no-caps color='warning' icon='upload' label='Importar backup' :loading='importando' @click='abrirSeletorBackup' />
            <q-btn unelevated no-caps color='positive' icon='mail' label='Enviar por e-mail' :loading='enviando_email' @click='enviarPorEmail' />
          </div>
        </div>
      </q-card>
    </div>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import {
  carregarConfiguracaoService,
  salvarConfiguracaoService,
  exportarBackupService,
  importarBackupService,
  enviarBackupEmailService
} from 'src/services/dominio/modulos-service'
import { exibirNotificação } from 'src/utils/loading-notify-utils'

export default defineComponent({
  name: 'configuracoes-page',
  setup () {
    const $q = useQuasar()
    const config = ref<any>({
      nome_portaria: 'Portaria Principal',
      exigir_documento_visitante: true,
      tempo_alerta_horas: 12,
      areas_comuns: '',
      tema_padrao: 'claro',
      email_backup_destino: '',
      smtp_host: '',
      smtp_port: 587,
      smtp_secure: false,
      smtp_user: '',
      smtp_pass: '',
      smtp_pass_configurada: false
    })
    const salvando = ref(false)
    const exportando = ref(false)
    const importando = ref(false)
    const enviando_email = ref(false)
    const mostrar_smtp_pass = ref(false)
    const input_backup = ref<HTMLInputElement | null>(null)

    async function carregar () {
      try {
        const dados = await carregarConfiguracaoService()
        config.value = {
          ...dados,
          exigir_documento_visitante: Boolean(dados.exigir_documento_visitante),
          smtp_secure: Boolean(dados.smtp_secure),
          smtp_pass: ''
        }
      } catch {
        exibirNotificação('Erro ao carregar configurações', 'error', 'negative')
      }
    }

    async function salvar () {
      salvando.value = true
      try {
        const atualizada = await salvarConfiguracaoService(config.value)
        config.value = {
          ...atualizada,
          exigir_documento_visitante: Boolean(atualizada.exigir_documento_visitante),
          smtp_secure: Boolean(atualizada.smtp_secure),
          smtp_pass: ''
        }
        exibirNotificação('Configurações salvas com sucesso!', 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao salvar configurações', 'error', 'negative')
      } finally {
        salvando.value = false
      }
    }

    async function baixarBackup () {
      exportando.value = true
      try {
        const dados = await exportarBackupService()
        const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `offport-backup-${new Date().toISOString().slice(0, 10)}.json`
        a.click()
        URL.revokeObjectURL(url)
        exibirNotificação('Backup exportado com sucesso!', 'check_circle', 'positive')
      } catch {
        exibirNotificação('Erro ao exportar backup', 'error', 'negative')
      } finally {
        exportando.value = false
      }
    }

    function abrirSeletorBackup () {
      input_backup.value?.click()
    }

    async function aoSelecionarBackup (event: Event) {
      const target = event.target as HTMLInputElement
      const arquivo = target.files?.[0]
      target.value = ''
      if (!arquivo) return

      try {
        const texto = await arquivo.text()
        const dados = JSON.parse(texto)
        const data_label = dados.exportado_em ? new Date(dados.exportado_em).toLocaleString('pt-BR') : 'data desconhecida'

        $q.dialog({
          title: 'Restaurar backup',
          message: `Deseja restaurar o backup "${arquivo.name}" (exportado em ${data_label})? Os dados atuais de portaria serão substituídos.`,
          cancel: { label: 'Cancelar', flat: true, noCaps: true },
          ok: { label: 'Restaurar agora', color: 'warning', unelevated: true, noCaps: true },
          persistent: true
        }).onOk(async () => {
          importando.value = true
          try {
            await importarBackupService(dados)
            await carregar()
            exibirNotificação('Backup restaurado com sucesso!', 'check_circle', 'positive')
          } catch (error: any) {
            exibirNotificação(error?.response?.data?.erro || 'Erro ao restaurar backup', 'error', 'negative')
          } finally {
            importando.value = false
          }
        })
      } catch {
        exibirNotificação('Arquivo JSON inválido. Selecione um backup gerado pelo offPort.', 'error', 'negative')
      }
    }

    async function enviarPorEmail () {
      enviando_email.value = true
      try {
        const resp = await enviarBackupEmailService(config.value.email_backup_destino)
        exibirNotificação(`Backup enviado com sucesso para ${resp.destino}!`, 'check_circle', 'positive')
      } catch (error: any) {
        exibirNotificação(error?.response?.data?.erro || 'Erro ao enviar backup por e-mail', 'error', 'negative')
      } finally {
        enviando_email.value = false
      }
    }

    onMounted(carregar)
    return {
      config,
      salvando,
      exportando,
      importando,
      enviando_email,
      mostrar_smtp_pass,
      input_backup,
      salvar,
      baixarBackup,
      abrirSeletorBackup,
      aoSelecionarBackup,
      enviarPorEmail
    }
  }
})
</script>
