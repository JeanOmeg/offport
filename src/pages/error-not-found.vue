<template>
  <div class='fullscreen flex flex-center q-pa-md'>
    <q-card class='offport-card q-pa-xl text-center' style='max-width: 440px; width: 100%;'>
      <q-icon name='explore_off' color='secondary' size='64px' class='q-mb-md' />
      <div class='text-h2 text-weight-bold text-primary q-mb-xs'>
        404
      </div>
      <div class='text-h6 q-mb-sm'>
        Página não encontrada
      </div>
      <p class='text-body2 text-grey-6 q-mb-lg'>
        O endereço acessado não existe ou ainda não está disponível no offPort.
      </p>
      <q-btn
        color='primary'
        unelevated
        no-caps
        icon='arrow_back'
        label='Voltar ao início'
        :to='rota_inicio'
      />
    </q-card>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue'
import { LocalStorage } from 'quasar'

export default defineComponent({
  name: 'error-not-found',

  setup () {
    const rota_inicio = computed(() => (LocalStorage.getItem('logado') ? '/visitantes' : '/'))
    return { rota_inicio }
  }
})
</script>
