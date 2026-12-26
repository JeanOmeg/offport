'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tabela_usuario = await queryInterface.describeTable('usuario')
    if (!tabela_usuario.token_version) {
      await queryInterface.addColumn('usuario', 'token_version', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      })
    }

    const indices = [
      { tabela: 'login', nome: 'idx_login_id_usuario', colunas: ['id_usuario'] },
      { tabela: 'visitante', nome: 'idx_visitante_nome', colunas: ['nome'] },
      { tabela: 'visitante', nome: 'idx_visitante_data_entrada', colunas: ['data_entrada'] },
      { tabela: 'visitante', nome: 'idx_visitante_data_saida', colunas: ['data_saida'] },
      { tabela: 'visitante', nome: 'idx_visitante_apartamento', colunas: ['apartamento'] },
      { tabela: 'prestador_servico', nome: 'idx_prestador_data_saida', colunas: ['data_saida'] },
      { tabela: 'reserva', nome: 'idx_reserva_area_data_status', colunas: ['area', 'data_reserva', 'status'] },
      { tabela: 'recebido', nome: 'idx_recebido_status', colunas: ['status'] },
      { tabela: 'ocorrencia', nome: 'idx_ocorrencia_status', colunas: ['status'] },
      { tabela: 'garagem', nome: 'idx_garagem_vaga', colunas: ['vaga'] }
    ]

    for (const idx of indices) {
      await queryInterface.sequelize.query(
        `CREATE INDEX IF NOT EXISTS ${idx.nome} ON ${idx.tabela} (${idx.colunas.join(', ')})`
      )
    }
  },

  async down (queryInterface) {
    const nomes = [
      'idx_login_id_usuario',
      'idx_visitante_nome',
      'idx_visitante_data_entrada',
      'idx_visitante_data_saida',
      'idx_visitante_apartamento',
      'idx_prestador_data_saida',
      'idx_reserva_area_data_status',
      'idx_recebido_status',
      'idx_ocorrencia_status',
      'idx_garagem_vaga'
    ]

    for (const nome of nomes) {
      await queryInterface.sequelize.query(`DROP INDEX IF EXISTS ${nome}`)
    }

    const tabela_usuario = await queryInterface.describeTable('usuario')
    if (tabela_usuario.token_version) {
      await queryInterface.removeColumn('usuario', 'token_version')
    }
  }
}
