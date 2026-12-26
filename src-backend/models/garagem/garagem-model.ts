import { db } from '../../util/db'
import { DataTypes } from 'sequelize'

export const GaragemModel = db.define<any>(
  'garagem',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    vaga: { type: DataTypes.TEXT, allowNull: false },
    bloco: { type: DataTypes.TEXT },
    apartamento: { type: DataTypes.INTEGER },
    morador: { type: DataTypes.TEXT },
    veiculo: { type: DataTypes.TEXT },
    placa: { type: DataTypes.TEXT },
    tipo: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Morador' },
    status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Livre' },
    observacao: { type: DataTypes.TEXT },
    data_criacao: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_edicao: { type: DataTypes.TEXT }
  },
  { freezeTableName: true, timestamps: false }
)
