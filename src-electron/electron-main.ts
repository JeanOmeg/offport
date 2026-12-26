import { app, BrowserWindow, dialog, session } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

const platform = process.platform || os.platform()
let mainWindow: BrowserWindow | undefined
let serverModuleRef: any = null

const lock_obtido = app.requestSingleInstanceLock()
if (!lock_obtido) {
  app.quit()
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) {
      mainWindow.restore()
    }
    mainWindow.focus()
  }
})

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

function configurarCsp () {
  const is_dev = process.env.NODE_ENV === 'development'
  const porta_api = process.env.PORTA_EXPRESS || process.env.PORTA || '8080'
  const connect_src = is_dev
    ? `'self' http://127.0.0.1:${porta_api} http://localhost:${porta_api} ws://localhost:* ws://127.0.0.1:*`
    : `'self' http://127.0.0.1:${porta_api} http://localhost:${porta_api}`
  const script_src = is_dev ? "'self' 'unsafe-eval' 'unsafe-inline'" : "'self'"
  const csp = [
    "default-src 'self'",
    `script-src ${script_src}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connect_src}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'"
  ].join('; ')

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp]
      }
    })
  })
}

function createWindow () {
  mainWindow = new BrowserWindow({
    icon: path.resolve(__dirname, 'icons/icon.png'),
    show: false,
    autoHideMenuBar: true,
    title: 'OffPort - Solução completa e offline para seu condomínio',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      preload: path.resolve(__dirname, process.env.QUASAR_ELECTRON_PRELOAD),
      devTools: process.env.NODE_ENV === 'development'
    }
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const app_url = process.env.APP_URL || ''
    const permitida = url.startsWith('file://') || (app_url && url.startsWith(app_url))
    if (!permitida) {
      event.preventDefault()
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

async function startServer (): Promise<boolean> {
  try {
    configurarBancoProducao()
    process.env.OFFPORT_MANUAL_START = 'true'
    serverModuleRef = require('../src-backend/app_server.ts')
    if (typeof serverModuleRef.iniciarServidor === 'function') {
      await serverModuleRef.iniciarServidor()
    }
    return true
  } catch (error: any) {
    console.error('Erro ao iniciar o servidor:', error)
    dialog.showErrorBox(
      'Erro ao iniciar o offPort',
      `Não foi possível iniciar o servidor interno.\n\nDetalhe: ${error?.message || 'Erro desconhecido'}`
    )
    app.quit()
    return false
  }
}

app.whenReady().then(async () => {
  if (!lock_obtido) {
    return
  }
  configurarCsp()
  const ok = await startServer()
  if (!ok) {
    return
  }
  createWindow()

  app.on('activate', () => {
    if (mainWindow === undefined) {
      createWindow()
    }
  })
})

app.on('before-quit', async () => {
  if (serverModuleRef && typeof serverModuleRef.fecharServidor === 'function') {
    try {
      await serverModuleRef.fecharServidor()
    } catch {
      // Ignora erro no encerramento
    }
  }
})

app.on('window-all-closed', () => {
  if (platform !== 'darwin') {
    app.quit()
  }
})
