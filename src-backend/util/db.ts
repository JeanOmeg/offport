import { Sequelize } from 'sequelize'
import * as dotenv from 'dotenv'
import path from 'path'

dotenv.config()

function resolverCaminhoBanco (): string {
  if (process.env.DB_STORAGE_PATH) {
    return process.env.DB_STORAGE_PATH
  }
  if (process.env.NODE_ENV === 'production' && process.resourcesPath) {
    return path.join(process.resourcesPath, 'db.sqlite')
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
  logging: process.env.NODE_ENV === 'test' ? false : console.log
})
