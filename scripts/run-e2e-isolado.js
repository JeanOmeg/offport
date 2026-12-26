const { spawn } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const is_win = process.platform === 'win32'
const db_origem = path.resolve(process.cwd(), 'db.sqlite')
const db_temp = path.join(os.tmpdir(), `offport-e2e-${Date.now()}.sqlite`)

function esperarUrl (url, timeout_ms = 60000) {
  const inicio = Date.now()
  return new Promise((resolve, reject) => {
    async function tentar () {
      try {
        const res = await fetch(url)
        if (res.status > 0) {
          resolve()
          return
        }
      } catch {
        // Ainda subindo
      }
      if (Date.now() - inicio > timeout_ms) {
        reject(new Error(`Timeout aguardando ${url}`))
        return
      }
      setTimeout(tentar, 800)
    }
    tentar()
  })
}

function rodarComando (cmd, args, env) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, {
      stdio: 'inherit',
      shell: is_win,
      env: { ...process.env, ...env }
    })
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`Comando "${cmd} ${args.join(' ')}" falhou com código ${code}`))
    })
    proc.on('error', reject)
  })
}

function matarArvore (proc) {
  if (!proc || !proc.pid) return
  try {
    if (is_win) {
      spawn('taskkill', ['/pid', String(proc.pid), '/f', '/t'], { stdio: 'ignore' })
    } else {
      proc.kill('SIGTERM')
    }
  } catch {
    // Ignora
  }
}

async function main () {
  if (!fs.existsSync(db_origem)) {
    throw new Error('db.sqlite não encontrado. Execute "yarn db:init" primeiro.')
  }
  fs.copyFileSync(db_origem, db_temp)

  const env_comum = {
    DB_STORAGE_PATH: db_temp,
    PORTA_EXPRESS: '8080',
    PORT_QUASAR: '9000',
    API_DEV: 'http://127.0.0.1:8080',
    API_PROD: 'http://127.0.0.1:8080',
    AUTH_SECRET: 'segredo-e2e-isolado-offport-2026'
  }

  let backend_proc = null
  let frontend_proc = null

  try {
    console.log('[E2E] Compilando backend...')
    await rodarComando('yarn', ['tsc', '-p', 'tsconfig.test.json'], env_comum)

    console.log(`[E2E] Subindo backend Express em banco isolado (${db_temp})...`)
    backend_proc = spawn('node', [path.resolve(process.cwd(), '.test-build/app_server.js')], {
      stdio: 'pipe',
      env: { ...process.env, ...env_comum, NODE_ENV: 'development' }
    })
    backend_proc.stderr.on('data', (d) => process.stderr.write(d))

    await esperarUrl('http://127.0.0.1:8080/login', 20000)

    console.log('[E2E] Subindo frontend Quasar em http://localhost:9000...')
    frontend_proc = spawn('yarn', ['quasar', 'dev', '-p', '9000'], {
      stdio: 'pipe',
      shell: is_win,
      env: { ...process.env, ...env_comum, BROWSER: 'none' }
    })
    frontend_proc.stderr.on('data', (d) => process.stderr.write(d))

    await esperarUrl('http://localhost:9000', 90000)

    console.log('[E2E] Executando Playwright...')
    await rodarComando('npx', ['playwright', 'test'], env_comum)
    console.log('[E2E] Todos os testes E2E passaram com sucesso!')
  } finally {
    matarArvore(frontend_proc)
    matarArvore(backend_proc)
    await new Promise((r) => setTimeout(r, 1000))
    for (const arq of [db_temp, `${db_temp}-wal`, `${db_temp}-shm`, `${db_temp}.bak`]) {
      if (fs.existsSync(arq)) {
        try { fs.unlinkSync(arq) } catch { /* ignora */ }
      }
    }
  }
}

main().catch((err) => {
  console.error('[E2E] Falha:', err.message)
  process.exit(1)
})
