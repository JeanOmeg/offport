<template>
  <q-page class='q-pa-md q-pa-lg-lg'>
    <div class='column no-wrap q-gutter-y-md' style='max-width: 1440px; margin: 0 auto;'>
      <div class='row items-center justify-between q-col-gutter-sm'>
        <div class='col-12 col-sm-auto'>
          <div class='text-h5 text-weight-bold'>
            Controladores de Acesso
          </div>
          <div class='text-body2 text-grey-6'>
            Gerencie usuários, perfis de acesso e turnos da portaria.
          </div>
        </div>

        <div class='col-12 col-sm-auto row items-center q-gutter-sm'>
          <q-btn
            outline
            no-caps
            color='secondary'
            icon='lock_reset'
            label='Alterar minha senha'
            @click='abrirModalSenha'
          />
          <q-btn
            outline
            no-caps
            color='secondary'
            icon='refresh'
            label='Atualizar'
            :loading='carregando'
            @click='carregarUsuarios'
          />
          <q-btn
            unelevated
            no-caps
            color='primary'
            icon='person_add'
            label='Novo Controlador'
            @click='abrirNovoUsuario'
          />
        </div>
      </div>

      <div class='row q-col-gutter-md'>
        <div class='col-12 col-sm-4'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Total de usuários
                </div>
                <div class='text-h4 text-weight-bold q-mt-xs'>
                  {{ usuarios_filtrados.length }}
                </div>
              </div>
              <q-avatar color='blue-1' text-color='primary' icon='manage_accounts' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-4'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Controladores
                </div>
                <div class='text-h4 text-weight-bold text-secondary q-mt-xs'>
                  {{ total_controladores }}
                </div>
              </div>
              <q-avatar color='light-blue-1' text-color='secondary' icon='badge' size='46px' />
            </div>
          </q-card>
        </div>

        <div class='col-12 col-sm-4'>
          <q-card flat class='offport-kpi-card full-height q-pa-md'>
            <div class='row items-center justify-between no-wrap full-height'>
              <div>
                <div class='text-caption text-grey-6 text-uppercase text-weight-medium'>
                  Síndicos (Admin)
                </div>
                <div class='text-h4 text-weight-bold text-positive q-mt-xs'>
                  {{ total_sindicos }}
                </div>
              </div>
              <q-avatar color='green-1' text-color='positive' icon='admin_panel_settings' size='46px' />
            </div>
          </q-card>
        </div>
      </div>

      <q-card flat class='offport-card q-pa-md'>
        <q-input
          v-model='busca_rapida'
          outlined
          dense
          clearable
          placeholder='Buscar por nome, login, e-mail, função ou turno...'
        >
          <template #prepend>
            <q-icon name='search' color='secondary' />
          </template>
        </q-input>
      </q-card>

      <q-card flat class='offport-card overflow-hidden'>
        <q-table
          flat
          class='offport-table'
          :rows='usuarios_filtrados'
          :columns='colunas'
          row-key='id'
          :loading='carregando'
          :dense='$q.screen.lt.lg'
          :rows-per-page-options='[10, 25, 50]'
          rows-per-page-label='Registros por página'
          :pagination-label='(first, end, total) => `${first}-${end} de ${total} usuários`'
        >
          <template #body-cell-perfil='props'>
            <q-td :props='props'>
              <q-badge
                :color='Number(props.row.id_tipo_usuario) === 2 ? "positive" : "secondary"'
                :label='Number(props.row.id_tipo_usuario) === 2 ? "Síndico" : "Controlador"'
                rounded
                class='q-px-sm q-py-xs'
              />
            </q-td>
          </template>

          <template #body-cell-acoes='props'>
            <q-td :props='props' class='offport-sticky-actions q-gutter-xs no-wrap'>
              <q-btn
                v-if='props.row.id !== id_usuario_logado'
                flat
                round
                dense
                size='sm'
                color='warning'
                icon='vpn_key'
                aria-label='Alterar senha do controlador'
                @click.stop='abrirModalSenhaUsuario(props.row)'
              >
                <q-tooltip>Alterar senha</q-tooltip>
              </q-btn>
              <q-btn
                v-if='props.row.id !== id_usuario_logado'
                flat
                round
                dense
                size='sm'
                color='orange'
                icon='lock_reset'
                aria-label='Resetar senha do controlador'
                @click.stop='confirmarResetSenha(props.row)'
              >
                <q-tooltip>Resetar para senha padrão</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                dense
                size='sm'
                color='secondary'
                icon='visibility'
                aria-label='Visualizar controlador'
                @click.stop='visualizarUsuario(props.row)'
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
                aria-label='Editar controlador'
                @click.stop='editarUsuario(props.row)'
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
                aria-label='Excluir controlador'
                :disable='props.row.id === id_usuario_logado'
                @click.stop='confirmarExclusao(props.row)'
              >
                <q-tooltip>{{ props.row.id === id_usuario_logado ? 'Não é possível excluir seu próprio usuário' : 'Excluir' }}</q-tooltip>
              </q-btn>
            </q-td>
          </template>

          <template #no-data>
            <div class='full-width column items-center justify-center q-pa-xl text-center'>
              <q-icon name='person_off' size='48px' color='grey-5' class='q-mb-sm' />
              <div class='text-subtitle1 text-weight-medium'>
                Nenhum usuário encontrado
              </div>
            </div>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model='popup_usuario' persistent>
      <q-card class='offport-dialog-card'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='row items-center q-gutter-sm'>
            <q-avatar
              :color='visualizar ? "secondary" : "primary"'
              text-color='white'
              :icon='visualizar ? "visibility" : usuario_form.id ? "edit" : "person_add"'
              size='36px'
            />
            <div>
              <div class='text-h6 text-weight-bold'>
                {{ visualizar ? 'Detalhes do Usuário' : usuario_form.id ? 'Editar Usuário' : 'Novo Usuário' }}
              </div>
              <div class='text-caption text-grey-6'>
                {{ visualizar ? 'Modo somente leitura' : 'Campos marcados com * são obrigatórios' }}
              </div>
            </div>
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal' @click='fecharModal'>
            <q-tooltip>Fechar</q-tooltip>
          </q-btn>
        </q-card-section>

        <q-separator />

        <q-form @submit='salvarUsuario' class='column no-wrap col overflow-hidden'>
          <q-card-section class='scroll col q-pa-md'>
            <div class='row q-col-gutter-md'>
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='usuario_form.nome'
                label='Nome *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe o nome' ]"
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='usuario_form.login'
                label='Login *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe o login' ]"
              />
              <q-select
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                emit-value
                map-options
                v-model='usuario_form.id_tipo_usuario'
                :options='opcoes_perfil'
                label='Perfil *'
                :readonly='visualizar'
              />

              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='usuario_form.email'
                type='email'
                label='E-mail *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.includes('@')) || 'Informe um e-mail válido' ]"
              />
              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='usuario_form.telefone'
                label='Telefone *'
                mask='(##) ##### - ####'
                unmasked-value
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.length >= 10) || 'Informe o telefone' ]"
              />
              <q-input
                v-if='!visualizar'
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='usuario_form.senha'
                :type='mostrar_senha ? "text" : "password"'
                :label='usuario_form.id ? "Nova Senha (opcional)" : "Senha *"'
                lazy-rules
                :rules="[ (val) => usuario_form.id ? (!val || val.length >= 4) : (val && val.length >= 4) || 'Mínimo 4 caracteres' ]"
              >
                <template #append>
                  <q-icon
                    :name='mostrar_senha ? "visibility_off" : "visibility"'
                    class='cursor-pointer'
                    @click='mostrar_senha = !mostrar_senha'
                  />
                </template>
              </q-input>

              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='usuario_form.funcao' label='Função' :readonly='visualizar' />
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='usuario_form.turno' label='Turno *' :readonly='visualizar' />
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='usuario_form.empresa' label='Empresa *' :readonly='visualizar' />

              <q-input
                class='col-12 col-sm-6 col-md-4'
                outlined
                dense
                v-model='usuario_form.endereco'
                label='Endereço *'
                lazy-rules
                :readonly='visualizar'
                :rules="[ (val) => (val && val.trim().length > 0) || 'Informe o endereço' ]"
              />
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='usuario_form.bairro' label='Bairro *' :readonly='visualizar' />
              <q-input class='col-12 col-sm-6 col-md-4' outlined dense v-model='usuario_form.cidade' label='Cidade *' :readonly='visualizar' />

              <q-input
                class='col-12'
                outlined
                dense
                type='textarea'
                autogrow
                v-model='usuario_form.observacao'
                label='Observações'
                :readonly='visualizar'
              />
            </div>
          </q-card-section>

          <q-separator />

          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <template v-if='visualizar'>
              <q-btn flat no-caps color='grey-7' label='Fechar' @click='fecharModal' />
              <q-btn unelevated no-caps color='primary' icon='edit' label='Editar' @click='visualizar = false' />
            </template>
            <template v-else>
              <q-btn flat no-caps color='grey-7' label='Cancelar' :disable='salvando' @click='fecharModal' />
              <q-btn unelevated no-caps color='primary' icon='save' label='Salvar' type='submit' :loading='salvando' />
            </template>
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <q-dialog v-model='popup_senha' persistent>
      <q-card class='offport-dialog-card' style='max-width: 460px !important;'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='row items-center q-gutter-sm'>
            <q-avatar color='secondary' text-color='white' icon='lock_reset' size='36px' />
            <div>
              <div class='text-h6 text-weight-bold'>
                Alterar minha senha
              </div>
              <div class='text-caption text-grey-6'>
                Atualize a senha de acesso do usuário logado
              </div>
            </div>
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal de senha' @click='popup_senha = false' />
        </q-card-section>

        <q-separator />

        <q-form @submit='alterarMinhaSenha'>
          <q-card-section class='q-gutter-y-md q-pa-md'>
            <q-input
              outlined
              dense
              v-model='senha_form.atual'
              type='password'
              label='Senha atual *'
              lazy-rules
              :rules="[ (v) => Boolean(v) || 'Informe a senha atual' ]"
            />
            <q-input
              outlined
              dense
              v-model='senha_form.nova'
              type='password'
              label='Nova senha *'
              lazy-rules
              :rules="[ (v) => (v && v.length >= 4) || 'Mínimo 4 caracteres' ]"
            />
            <q-input
              outlined
              dense
              v-model='senha_form.confirmacao'
              type='password'
              label='Confirmar nova senha *'
              lazy-rules
              :rules="[ (v) => v === senha_form.nova || 'As senhas não conferem' ]"
            />
          </q-card-section>

          <q-separator />

          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <q-btn flat no-caps color='grey-7' label='Cancelar' :disable='salvando_senha' @click='popup_senha = false' />
            <q-btn unelevated no-caps color='secondary' icon='lock_reset' label='Atualizar senha' type='submit' :loading='salvando_senha' />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <q-dialog v-model='popup_senha_usuario' persistent>
      <q-card class='offport-dialog-card' style='max-width: 460px !important;'>
        <q-card-section class='row items-center justify-between q-pb-sm'>
          <div class='row items-center q-gutter-sm'>
            <q-avatar color='warning' text-color='white' icon='vpn_key' size='36px' />
            <div>
              <div class='text-h6 text-weight-bold'>
                Alterar senha de usuário
              </div>
              <div class='text-caption text-grey-6'>
                {{ usuario_senha_alvo.nome }} ({{ usuario_senha_alvo.login }})
              </div>
            </div>
          </div>
          <q-btn flat round dense icon='close' aria-label='Fechar modal de senha do usuário' @click='popup_senha_usuario = false' />
        </q-card-section>

        <q-separator />

        <q-form @submit='salvarSenhaUsuario'>
          <q-card-section class='q-gutter-y-md q-pa-md'>
            <q-input
              outlined
              dense
              v-model='senha_usuario_form.nova'
              :type='mostrar_senha_alvo ? "text" : "password"'
              label='Nova senha *'
              lazy-rules
              :rules="[ (v) => (v && v.length >= 4) || 'Mínimo 4 caracteres' ]"
            >
              <template #append>
                <q-icon
                  :name='mostrar_senha_alvo ? "visibility_off" : "visibility"'
                  class='cursor-pointer'
                  @click='mostrar_senha_alvo = !mostrar_senha_alvo'
                />
              </template>
            </q-input>
            <q-input
              outlined
              dense
              v-model='senha_usuario_form.confirmacao'
              :type='mostrar_senha_alvo ? "text" : "password"'
              label='Confirmar nova senha *'
              lazy-rules
              :rules="[ (v) => v === senha_usuario_form.nova || 'As senhas não conferem' ]"
            />
          </q-card-section>

          <q-separator />

          <q-card-actions align='right' class='q-pa-md q-gutter-sm'>
            <q-btn flat no-caps color='grey-7' label='Cancelar' :disable='salvando_senha_usuario' @click='popup_senha_usuario = false' />
            <q-btn unelevated no-caps color='primary' icon='save' label='Salvar nova senha' type='submit' :loading='salvando_senha_usuario' />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script lang="ts">
import controladores from 'src/pages/controladores/controladores'
export default controladores
</script>
