import { db } from '../../util/db'
import { DataTypes } from 'sequelize'

export const OcorrenciaModel = db.define<any>(
  'ocorrencia',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    titulo: { type: DataTypes.TEXT, allowNull: false },
    categoria: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Outros' },
    prioridade: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Média' },
    status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Aberta' },
    apartamento: { type: DataTypes.INTEGER },
    bloco: { type: DataTypes.TEXT },
    registrado_por: { type: DataTypes.TEXT, allowNull: false },
    descricao: { type: DataTypes.TEXT, allowNull: false },
    resolucao: { type: DataTypes.TEXT },
    data_ocorrencia: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_criacao: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_edicao: { type: DataTypes.TEXT }
  },
  { freezeTableName: true, timestamps: false }
)
