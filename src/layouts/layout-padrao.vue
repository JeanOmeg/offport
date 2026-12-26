<template>
  <q-layout view='hHh LpR lFr'>
    <toolbar />
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script lang='ts'>
import { defineComponent } from 'vue'
import toolbar from '../components/comp-toolbar.vue'

export default defineComponent({
  name: 'layout-padrao',
  components: {
    toolbar
  },

  setup () {
    return {}
  }
})
</script>
