<template>
  <q-page class='login-page flex flex-center q-pa-md' :class="{ 'login-page--dark': $q.dark.isActive }">
    <q-btn
      flat
      round
      dense
      class='fixed-top-right q-ma-md'
      :icon='$q.dark.isActive ? "light_mode" : "dark_mode"'
      aria-label='Alternar tema claro e escuro'
      @click='alternarTema'
    >
      <q-tooltip>{{ $q.dark.isActive ? 'Modo claro' : 'Modo escuro' }}</q-tooltip>
    </q-btn>

    <div class='login-container'>
      <q-card class='offport-card login-card overflow-hidden'>
        <!-- Painel lateral de marca e ilustração -->
        <div class='login-hero'>
          <div class='login-hero-brand'>
            <div class='row items-center no-wrap q-mb-xs'>
              <q-icon name='shield' :color='$q.dark.isActive ? "light-blue-4" : "primary"' size='28px' class='q-mr-xs' />
              <span class='text-h4 text-weight-bold' :class='$q.dark.isActive ? "text-white" : "text-primary"'>off</span>
              <span class='text-h4 text-weight-bold text-italic' :class='$q.dark.isActive ? "text-light-blue-3" : "text-secondary"'>Port</span>
            </div>
            <div class='text-body2 login-hero-subtitle'>
              Controle de acesso e gestão de portaria 100% offline.
            </div>
          </div>

          <div class='login-illustration-badge'>
            <q-img
              src='../../assets/offPort.png'
              fit='contain'
              width='170px'
              height='170px'
              no-spinner
            />
          </div>

          <div class='login-hero-features'>
            <div class='row items-center no-wrap q-gutter-x-sm text-caption'>
              <q-icon name='wifi_off' size='18px' color='secondary' />
              <span>Funciona localmente sem depender de internet</span>
            </div>
            <div class='row items-center no-wrap q-gutter-x-sm text-caption'>
              <q-icon name='verified_user' size='18px' color='secondary' />
              <span>Registro ágil de visitantes, entradas e saídas</span>
            </div>
          </div>
        </div>

        <!-- Painel do formulário -->
        <div class='login-form-panel'>
          <div class='login-mobile-brand'>
            <div class='row items-center justify-center no-wrap q-mb-sm'>
              <q-icon name='shield' :color='$q.dark.isActive ? "light-blue-4" : "primary"' size='26px' class='q-mr-xs' />
              <span class='text-h4 text-weight-bold' :class='$q.dark.isActive ? "text-white" : "text-primary"'>off</span>
              <span class='text-h4 text-weight-bold text-italic' :class='$q.dark.isActive ? "text-light-blue-3" : "text-secondary"'>Port</span>
            </div>
          </div>

          <div class='q-mb-lg'>
            <div class='text-h5 text-weight-bold q-mb-xs'>
              Acessar portaria
            </div>
            <div class='text-body2 text-grey-6'>
              Informe seu login e senha para entrar no sistema.
            </div>
          </div>

          <q-form @submit='enviarLogin' class='q-gutter-y-md'>
            <q-input
              v-model='formulario.login'
              outlined
              dense
              type='text'
              label='Login'
              autocomplete='username'
              lazy-rules
              :disable='carregando'
              :rules="[ (val) => (val && val.length > 0 && val.length < 40) || 'Preencha o campo de login corretamente!' ]"
            >
              <template #prepend>
                <q-icon name='person' color='secondary' />
              </template>
            </q-input>

            <q-input
              v-model='formulario.senha'
              outlined
              dense
              :type='mostrar_senha ? "text" : "password"'
              label='Senha'
              autocomplete='current-password'
              lazy-rules
              :disable='carregando'
              :rules="[ (val) => (val && val.length > 0 && val.length < 40) || 'Preencha o campo de senha corretamente!' ]"
            >
              <template #prepend>
                <q-icon name='lock' color='secondary' />
              </template>
              <template #append>
                <q-btn
                  flat
                  round
                  dense
                  size='sm'
                  :icon='mostrar_senha ? "visibility_off" : "visibility"'
                  :aria-label='mostrar_senha ? "Ocultar senha" : "Mostrar senha"'
                  @click='mostrar_senha = !mostrar_senha'
                />
              </template>
            </q-input>

            <div class='q-pt-xs'>
              <q-btn
                color='primary'
                unelevated
                no-caps
                size='md'
                type='submit'
                label='Entrar'
                icon-right='login'
                class='full-width'
                style='height: 44px; border-radius: 8px;'
                :loading='carregando'
              />
            </div>
          </q-form>
        </div>
      </q-card>

      <div class='text-center q-mt-md text-caption text-grey-6'>
        <div>Venda proibida · Software livre (LGPL-3.0)</div>
        <div>Desenvolvido por Jean Fernandes — github.com/JeanOmeg</div>
      </div>
    </div>
  </q-page>
</template>

<script lang="ts">
import loginPage from 'src/pages/login/login-page'
export default loginPage
</script>

<style scoped lang="scss">
.login-container {
  width: 100%;
  max-width: 860px;
}

.login-card {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 480px;
}

.login-hero {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 40px 36px;
  background: linear-gradient(155deg, #e0f2fe 0%, #f0f9ff 55%, #dbeafe 100%);
  border-right: 1px solid rgba(15, 23, 42, 0.08);
}

.login-hero-subtitle {
  color: #334155;
}

.login-illustration-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 210px;
  height: 210px;
  margin: 20px auto;
  border-radius: 28px;
  background: #ffffff;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
}

.login-hero-features {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #334155;
}

.login-form-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 44px 40px;
}

.login-mobile-brand {
  display: none;
}

.login-page--dark .login-hero {
  background: linear-gradient(155deg, #0f172a 0%, #1e293b 100%);
  border-right-color: rgba(148, 163, 184, 0.14);
}

.login-page--dark .login-hero-subtitle,
.login-page--dark .login-hero-features {
  color: #cbd5e1;
}

.login-page--dark .login-illustration-badge {
  background: rgba(248, 250, 252, 0.96);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
}

@media (max-width: 767px) {
  .login-card {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .login-hero {
    display: none;
  }

  .login-mobile-brand {
    display: block;
  }

  .login-form-panel {
    padding: 32px 24px;
  }
}
</style>
