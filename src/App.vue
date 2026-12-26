<template>
  <router-view />
</template>

<script lang="ts">
import { defineComponent, onMounted } from 'vue'
import { LocalStorage, useQuasar } from 'quasar'

export default defineComponent({
  name: 'app',

  setup () {
    const $q = useQuasar()
    onMounted(() => {
      const dark_salvo = LocalStorage.getItem('dark_mode')
      if (typeof dark_salvo === 'boolean') {
        $q.dark.set(dark_salvo)
      }
    })
    return {}
  }
})
</script>
