import { app, BrowserWindow } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

const platform = process.platform || os.platform()
let mainWindow: BrowserWindow | undefined

function configurarBancoProducao () {
  if (app.isPackaged) {
    const destino = path.join(app.getPath('userData'), 'db.sqlite')
    const origem = path.join(process.resourcesPath, 'db.sqlite')
    if (!fs.existsSync(destino) && fs.existsSync(origem)) {
      fs.copyFileSync(origem, destino)
    }
    process.env.DB_STORAGE_PATH = destino
  }
}

function createWindow () {
  mainWindow = new BrowserWindow({
    icon: path.resolve(__dirname, 'icons/icon.png'),
    show: false,
    autoHideMenuBar: true,
    title: 'OffPort - Solução completa e offline para seu condomínio',
    webPreferences: {
      contextIsolation: true,
      preload: path.resolve(__dirname, process.env.QUASAR_ELECTRON_PRELOAD),
      devTools: process.env.NODE_ENV === 'development'
    }
  })

  mainWindow.loadURL(process.env.APP_URL)

  mainWindow.on('ready-to-show', () => {
    mainWindow?.setMinimumSize(1024, 680)
    mainWindow?.maximize()
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.on('closed', () => {
    mainWindow = undefined
  })
}

async function startServer () {
  try {
    configurarBancoProducao()
    const serverModule = require('../src-backend/app_server.ts')
    if (typeof serverModule.iniciarServidor === 'function') {
      await serverModule.iniciarServidor()
    }
  } catch (error) {
    console.error('Erro ao iniciar o servidor:', error)
  }
}

app.whenReady().then(async () => {
  await startServer()
  createWindow()

  app.on('activate', () => {
    if (mainWindow === undefined) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (platform !== 'darwin') {
    app.quit()
  }
})
