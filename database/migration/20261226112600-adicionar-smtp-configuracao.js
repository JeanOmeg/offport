'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('configuracao', 'email_backup_destino', { type: Sequelize.TEXT })
    await queryInterface.addColumn('configuracao', 'smtp_host', { type: Sequelize.TEXT })
    await queryInterface.addColumn('configuracao', 'smtp_port', { type: Sequelize.INTEGER, defaultValue: 587 })
    await queryInterface.addColumn('configuracao', 'smtp_secure', { type: Sequelize.BOOLEAN, defaultValue: false })
    await queryInterface.addColumn('configuracao', 'smtp_user', { type: Sequelize.TEXT })
    await queryInterface.addColumn('configuracao', 'smtp_pass', { type: Sequelize.TEXT })
  },

  async down (queryInterface) {
    await queryInterface.removeColumn('configuracao', 'smtp_pass')
    await queryInterface.removeColumn('configuracao', 'smtp_user')
    await queryInterface.removeColumn('configuracao', 'smtp_secure')
    await queryInterface.removeColumn('configuracao', 'smtp_port')
    await queryInterface.removeColumn('configuracao', 'smtp_host')
    await queryInterface.removeColumn('configuracao', 'email_backup_destino')
  }
}
