import { Sequelize } from 'sequelize'
import fs from 'fs'
import path from 'path'

export function resolverCaminhoBanco (): string {
  if (process.env.DB_STORAGE_PATH) {
    return process.env.DB_STORAGE_PATH
  }
  const resources_path = (process as any).resourcesPath as string | undefined
  if (process.env.NODE_ENV === 'production' && resources_path) {
    return path.join(resources_path, 'db.sqlite')
  }
  return './db.sqlite'
}

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error compatibilidade com @types/sequelize legado
export const db = new Sequelize({
  database: 'offport',
  dialect: 'sqlite',
  storage: resolverCaminhoBanco(),
  seederStorage: 'sequelize',
  seederStorageTableName: 'SequelizeData',
  logging: process.env.NODE_ENV === 'development' && process.env.DB_LOGGING === 'true'
    ? console.log
    : false
})

async function tabelaExiste (nome: string): Promise<boolean> {
  const [linhas] = await db.query(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = :nome",
    { replacements: { nome } }
  ) as any
  return Array.isArray(linhas) && linhas.length > 0
}

async function colunaExiste (tabela: string, coluna: string): Promise<boolean> {
  const [colunas] = await db.query(`PRAGMA table_info(${tabela})`) as any
  return Array.isArray(colunas) && colunas.some((c: any) => c.name === coluna)
}

async function criarBackupAntesMigracao (): Promise<void> {
  const caminho = resolverCaminhoBanco()
  if (caminho === ':memory:' || !fs.existsSync(caminho)) {
    return
  }
  try {
    const backup = `${caminho}.bak`
    if (!fs.existsSync(backup)) {
      fs.copyFileSync(caminho, backup)
    }
  } catch {
    // Ignora falha de backup auxiliar
  }
}

export async function executarMigracoesRuntime (): Promise<void> {
  const indices: Array<{ tabela: string; nome: string; colunas: string }> = [
    { tabela: 'login', nome: 'idx_login_id_usuario', colunas: 'id_usuario' },
    { tabela: 'visitante', nome: 'idx_visitante_nome', colunas: 'nome' },
    { tabela: 'visitante', nome: 'idx_visitante_data_entrada', colunas: 'data_entrada' },
    { tabela: 'visitante', nome: 'idx_visitante_data_saida', colunas: 'data_saida' },
    { tabela: 'visitante', nome: 'idx_visitante_apartamento', colunas: 'apartamento' },
    { tabela: 'prestador_servico', nome: 'idx_prestador_data_saida', colunas: 'data_saida' },
    { tabela: 'reserva', nome: 'idx_reserva_area_data_status', colunas: 'area, data_reserva, status' },
    { tabela: 'recebido', nome: 'idx_recebido_status', colunas: 'status' },
    { tabela: 'ocorrencia', nome: 'idx_ocorrencia_status', colunas: 'status' },
    { tabela: 'garagem', nome: 'idx_garagem_vaga', colunas: 'vaga' }
  ]

  if (await tabelaExiste('usuario')) {
    if (!(await colunaExiste('usuario', 'token_version'))) {
      await criarBackupAntesMigracao()
      await db.query('ALTER TABLE usuario ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1')
    }
  }

  if (await tabelaExiste('configuracao')) {
    const colunas_smtp = [
      { nome: 'email_backup_destino', ddl: 'ALTER TABLE configuracao ADD COLUMN email_backup_destino TEXT' },
      { nome: 'smtp_host', ddl: 'ALTER TABLE configuracao ADD COLUMN smtp_host TEXT' },
      { nome: 'smtp_port', ddl: 'ALTER TABLE configuracao ADD COLUMN smtp_port INTEGER DEFAULT 587' },
      { nome: 'smtp_user', ddl: 'ALTER TABLE configuracao ADD COLUMN smtp_user TEXT' },
      { nome: 'smtp_pass', ddl: 'ALTER TABLE configuracao ADD COLUMN smtp_pass TEXT' },
      { nome: 'smtp_secure', ddl: 'ALTER TABLE configuracao ADD COLUMN smtp_secure INTEGER NOT NULL DEFAULT 0' }
    ]
    for (const col of colunas_smtp) {
      if (!(await colunaExiste('configuracao', col.nome))) {
        await criarBackupAntesMigracao()
        await db.query(col.ddl)
      }
    }
  }

  for (const idx of indices) {
    if (await tabelaExiste(idx.tabela)) {
      await db.query(`CREATE INDEX IF NOT EXISTS ${idx.nome} ON ${idx.tabela} (${idx.colunas})`)
    }
  }
}

let banco_inicializado = false

export async function inicializarBanco (): Promise<void> {
  if (banco_inicializado) {
    return
  }
  await db.query('PRAGMA foreign_keys = ON')
  if (resolverCaminhoBanco() !== ':memory:') {
    await db.query('PRAGMA journal_mode = WAL')
  }
  await db.query('PRAGMA busy_timeout = 5000')
  await executarMigracoesRuntime()
  banco_inicializado = true
}

export async function fecharBanco (): Promise<void> {
  banco_inicializado = false
  await db.close()
}
