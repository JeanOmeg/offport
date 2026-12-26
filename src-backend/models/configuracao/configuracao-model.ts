import { db } from '../../util/db'
import { DataTypes } from 'sequelize'

export const ConfiguracaoModel = db.define<any>(
  'configuracao',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    nome_portaria: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Portaria Principal' },
    exigir_documento_visitante: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    tempo_alerta_horas: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 12 },
    areas_comuns: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Salão de Festas, Churrasqueira, Quadra Poliesportiva, Espaço Gourmet' },
    tema_padrao: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'claro' },
    email_backup_destino: { type: DataTypes.TEXT },
    smtp_host: { type: DataTypes.TEXT },
    smtp_port: { type: DataTypes.INTEGER, defaultValue: 587 },
    smtp_secure: { type: DataTypes.BOOLEAN, defaultValue: false },
    smtp_user: { type: DataTypes.TEXT },
    smtp_pass: { type: DataTypes.TEXT },
    data_criacao: { type: DataTypes.TEXT, allowNull: false, defaultValue: () => new Date().toISOString() },
    data_edicao: { type: DataTypes.TEXT }
  },
  { freezeTableName: true, timestamps: false }
)
