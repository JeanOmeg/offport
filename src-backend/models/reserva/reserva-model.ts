import { db } from '../../util/db'
import { DataTypes } from 'sequelize'

export const ReservaModel = db.define<any>(
  'reserva',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    area: { type: DataTypes.TEXT, allowNull: false },
    morador: { type: DataTypes.TEXT, allowNull: false },
    apartamento: { type: DataTypes.INTEGER, allowNull: false },
    bloco: { type: DataTypes.TEXT },
    data_reserva: { type: DataTypes.TEXT, allowNull: false },
    horario_inicio: { type: DataTypes.TEXT, allowNull: false },
    horario_fim: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Confirmada' },
    observacao: { type: DataTypes.TEXT },
    data_criacao: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_edicao: { type: DataTypes.TEXT }
  },
  { freezeTableName: true, timestamps: false }
)
