import { db } from '../../util/db'
import { DataTypes } from 'sequelize'

export const RecebidoModel = db.define<any>(
  'recebido',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    destinatario: { type: DataTypes.TEXT, allowNull: false },
    apartamento: { type: DataTypes.INTEGER, allowNull: false },
    bloco: { type: DataTypes.TEXT },
    descricao: { type: DataTypes.TEXT, allowNull: false },
    codigo_rastreio: { type: DataTypes.TEXT },
    entregador: { type: DataTypes.TEXT },
    recebido_por: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Aguardando retirada' },
    retirado_por: { type: DataTypes.TEXT },
    data_recebimento: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_retirada: { type: DataTypes.TEXT },
    observacao: { type: DataTypes.TEXT },
    data_criacao: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_edicao: { type: DataTypes.TEXT }
  },
  { freezeTableName: true, timestamps: false }
)
