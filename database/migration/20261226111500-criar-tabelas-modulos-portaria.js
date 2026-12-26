'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('recebido', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      destinatario: { type: Sequelize.TEXT, allowNull: false },
      apartamento: { type: Sequelize.INTEGER, allowNull: false },
      bloco: { type: Sequelize.TEXT },
      descricao: { type: Sequelize.TEXT, allowNull: false },
      codigo_rastreio: { type: Sequelize.TEXT },
      entregador: { type: Sequelize.TEXT },
      recebido_por: { type: Sequelize.TEXT, allowNull: false },
      status: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Aguardando retirada' },
      retirado_por: { type: Sequelize.TEXT },
      data_recebimento: { type: Sequelize.TEXT, allowNull: false },
      data_retirada: { type: Sequelize.TEXT },
      observacao: { type: Sequelize.TEXT },
      data_criacao: { type: Sequelize.TEXT, allowNull: false },
      data_edicao: { type: Sequelize.TEXT }
    })

    await queryInterface.createTable('reserva', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      area: { type: Sequelize.TEXT, allowNull: false },
      morador: { type: Sequelize.TEXT, allowNull: false },
      apartamento: { type: Sequelize.INTEGER, allowNull: false },
      bloco: { type: Sequelize.TEXT },
      data_reserva: { type: Sequelize.TEXT, allowNull: false },
      horario_inicio: { type: Sequelize.TEXT, allowNull: false },
      horario_fim: { type: Sequelize.TEXT, allowNull: false },
      status: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Confirmada' },
      observacao: { type: Sequelize.TEXT },
      data_criacao: { type: Sequelize.TEXT, allowNull: false },
      data_edicao: { type: Sequelize.TEXT }
    })

    await queryInterface.createTable('garagem', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      vaga: { type: Sequelize.TEXT, allowNull: false },
      bloco: { type: Sequelize.TEXT },
      apartamento: { type: Sequelize.INTEGER },
      morador: { type: Sequelize.TEXT },
      veiculo: { type: Sequelize.TEXT },
      placa: { type: Sequelize.TEXT },
      tipo: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Morador' },
      status: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Livre' },
      observacao: { type: Sequelize.TEXT },
      data_criacao: { type: Sequelize.TEXT, allowNull: false },
      data_edicao: { type: Sequelize.TEXT }
    })

    await queryInterface.createTable('ocorrencia', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      titulo: { type: Sequelize.TEXT, allowNull: false },
      categoria: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Outros' },
      prioridade: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Média' },
      status: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Aberta' },
      apartamento: { type: Sequelize.INTEGER },
      bloco: { type: Sequelize.TEXT },
      registrado_por: { type: Sequelize.TEXT, allowNull: false },
      descricao: { type: Sequelize.TEXT, allowNull: false },
      resolucao: { type: Sequelize.TEXT },
      data_ocorrencia: { type: Sequelize.TEXT, allowNull: false },
      data_criacao: { type: Sequelize.TEXT, allowNull: false },
      data_edicao: { type: Sequelize.TEXT }
    })

    await queryInterface.createTable('configuracao', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      nome_portaria: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Portaria Principal' },
      exigir_documento_visitante: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      tempo_alerta_horas: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 12 },
      areas_comuns: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'Salão de Festas, Churrasqueira, Quadra Poliesportiva, Espaço Gourmet' },
      tema_padrao: { type: Sequelize.TEXT, allowNull: false, defaultValue: 'claro' },
      data_criacao: { type: Sequelize.TEXT, allowNull: false },
      data_edicao: { type: Sequelize.TEXT }
    })
  },

  async down (queryInterface) {
    await queryInterface.dropTable('configuracao')
    await queryInterface.dropTable('ocorrencia')
    await queryInterface.dropTable('garagem')
    await queryInterface.dropTable('reserva')
    await queryInterface.dropTable('recebido')
  }
}
