<template>
  <q-header elevated class='bg-dark text-white'>
    <q-toolbar class='q-px-md' style='min-height: 60px;'>
      <q-btn
        flat
        dense
        round
        icon='menu'
        aria-label='Alternar menu lateral'
        class='q-mr-sm'
        @click='alternarMenu'
      >
        <q-tooltip>Menu</q-tooltip>
      </q-btn>

      <div class='row items-center no-wrap'>
        <q-icon name='shield' color='secondary' size='24px' class='q-mr-xs' />
        <span class='text-h6 text-weight-bold'>off</span>
        <span class='text-h6 text-weight-bold text-italic text-light-blue-4'>Port</span>
        <q-separator vertical inset color='blue-grey-7' class='q-mx-md gt-xs' />
        <span class='text-subtitle1 text-blue-grey-2 gt-xs ellipsis'>
          {{ titulo_pagina }}
        </span>
      </div>

      <q-space />

      <div class='row items-center q-gutter-sm no-wrap'>
        <q-btn
          flat
          round
          dense
          :icon='$q.dark.isActive ? "light_mode" : "dark_mode"'
          aria-label='Alternar tema claro e escuro'
          @click='alternarTema'
        >
          <q-tooltip>{{ $q.dark.isActive ? 'Modo claro' : 'Modo escuro' }}</q-tooltip>
        </q-btn>

        <div v-if='logado && nome_usuario' class='row items-center q-gutter-xs gt-xs q-px-sm q-py-xs rounded-borders' style='background: rgba(255, 255, 255, 0.08);'>
          <q-avatar size='26px' color='secondary' text-color='white' icon='person' />
          <div class='column q-ml-xs' style='line-height: 1.15;'>
            <span class='text-caption text-weight-medium text-white'>{{ nome_usuario }}</span>
            <span class='text-caption text-light-blue-3' style='font-size: 10px;'>{{ perfil_usuario }}</span>
          </div>
        </div>

        <q-btn
          v-if='logado'
          flat
          round
          dense
          color='red-4'
          icon='logout'
          aria-label='Sair do sistema'
          @click='confirmarLogout'
        >
          <q-tooltip>Sair</q-tooltip>
        </q-btn>
      </div>
    </q-toolbar>
  </q-header>

  <q-drawer
    v-model='drawer_aberto'
    :mini='mini_drawer'
    :mini-width='68'
    :width='248'
    :breakpoint='1024'
    show-if-above
    class='offport-drawer text-white column no-wrap justify-between'
  >
    <q-scroll-area class='fit'>
      <div class='q-pa-sm'>
        <div v-if='!mini_drawer' class='text-overline text-blue-grey-4 q-px-md q-pt-sm q-pb-xs'>
          Portaria
        </div>
        <q-list padding class='q-py-none'>
          <menu-toolbar
            v-for='menu in lista_menu'
            :key='menu.title'
            v-bind='menu'
            :mini='mini_drawer'
            @click='!menu.em_breve && (pagina = menu.title)'
          />
        </q-list>

        <q-separator color='blue-grey-8' class='q-my-md q-mx-md' />
        <div v-if='!mini_drawer' class='text-overline text-blue-grey-4 q-px-md q-pb-xs'>
          Administração
        </div>
        <q-list padding class='q-py-none'>
          <menu-toolbar
            v-for='link in lista_menu_admin_visivel'
            :key='link.title'
            v-bind='link'
            :mini='mini_drawer'
            @click='!link.em_breve && (pagina = link.title)'
          />
        </q-list>
      </div>
    </q-scroll-area>
  </q-drawer>
</template>

<script lang="ts">
import toolbar from 'src/components/comp-toolbar'
export default toolbar
</script>
