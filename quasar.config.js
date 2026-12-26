const { configure } = require('quasar/wrappers')
const path = require('path')
require('dotenv').config()


module.exports = configure(function (ctx) {
  return {
    supportTS: {
      tsCheckerConfig: {
        eslint: {
          enabled: true,
          files: ['./src/**/*.{ts,tsx,js,jsx,vue}', './src-backend/**/*.{ts,tsx,js,jsx,vue}']
        }
      }
    },

    boot: [
      'axios'
    ],

    sourceFiles: {
      electronMain: 'src-electron/electron-main',
      electronPreload: 'src-electron/electron-preload'
    },

    extends: [
      'plugin:@typescript-eslint/recommended',
      'plugin:vue/vue3-strongly-recommended'
    ],

    css: [
      'app.scss'
    ],

    extras: [
      'roboto-font',
      'material-icons'
    ],

    build: {
      vueRouterMode: ctx.modeName === 'electron' ? 'hash' : 'history',
      env: {
        API_URL: ctx.dev ? process.env.API_DEV : process.env.API_PROD,
        PORTA: process.env.PORTA_EXPRESS,
        PORTA_EXPRESS: process.env.PORTA_EXPRESS,
        URL: process.env.URL,
        URL_PORTA: process.env.URL,
        SALT: process.env.SALT || '10'
      }
    },

    devServer: {
      https: false,
      port: process.env.PORT_QUASAR,
      open: true
    },

    framework: {
      config: {
        brand: {
          dark: '#0f172a',
          primary: '#1e3a5f',
          secondary: '#0284c7',
          info: '#0ea5e9',

          'dark-page': '#0b1120',

          accent: '#6366f1',
          positive: '#16a34a',
          negative: '#dc2626',
          warning: '#d97706'
        }
      },

      iconSet: 'material-icons',
      plugins: [
        'LocalStorage',
        'Loading',
        'Notify',
        'Dialog'
      ]
    },

    pwa: {
      workboxPluginMode: 'GenerateSW',
      workboxOptions: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true
      },

      manifest: {
        name: 'offPort - Solução completa e offline para seu condomínio',
        productName: 'offPort - Solução completa e offline para seu condomínio',
        short_name: 'offPort',
        description: 'Solução completa e offline para seu condomínio',
        icons: [
          {
            src: 'icons/icon-128x128.png',
            sizes: '128x128',
            type: 'image/png'
          },
          {
            src: 'icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icons/icon-256x256.png',
            sizes: '256x256',
            type: 'image/png'
          },
          {
            src: 'icons/icon-384x384.png',
            sizes: '384x384',
            type: 'image/png'
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    },

    electron: {
      bundler: 'packager',
      packager: {
        extraResource: ['./db.sqlite'],
        appBundleId: 'com.offport.app',
        name: 'offPort',
        asar: true
      }
    }
  }
})
