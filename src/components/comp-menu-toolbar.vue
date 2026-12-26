<template>
  <q-item
    :clickable='!em_breve'
    :disable='em_breve'
    :to='em_breve ? undefined : route'
    exact
    class='offport-menu-item'
    active-class='offport-menu-item--active'
  >
    <q-item-section v-if='icon' avatar style='min-width: 36px;'>
      <q-icon :name='icon' size='20px' />
    </q-item-section>

    <q-item-section>
      <q-item-label class='text-body2'>
        {{ title }}
      </q-item-label>
    </q-item-section>

    <q-item-section v-if='em_breve' side>
      <q-badge color='blue-grey-7' text-color='blue-grey-2' label='Em breve' rounded />
    </q-item-section>

    <q-tooltip v-if='mini || em_breve' anchor='center right' self='center left' :offset='[10, 0]'>
      {{ em_breve ? `${title} (Em breve)` : title }}
    </q-tooltip>
  </q-item>
</template>

<script lang="ts">
import menuToolbar from './comp-menu-toolbar'
export default menuToolbar
</script>
