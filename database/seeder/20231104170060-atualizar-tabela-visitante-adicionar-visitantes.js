/* eslint-disable @typescript-eslint/ban-ts-comment */
'use strict'

const { faker } = require('@faker-js/faker')

const tabela = 'visitante'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface) {
    const agora = new Date().toISOString()
    const lista_visitante = []
    for (let i = 0; i < 20; i++) {
      lista_visitante.push({
        nome: faker.person.fullName(),
        documento: '123456789123',
        morador: faker.person.fullName(),
        controlador: 'José da Silva',
        contato: '4112345678',
        apartamento: faker.number.int({ min: 1, max: 150 }),
        bloco: 'A',
        data_entrada: agora,
        data_criacao: agora
      })
    }

    await queryInterface.bulkInsert(tabela, lista_visitante)
  },

  async down (queryInterface) {
    await queryInterface.bulkDelete(tabela, {
      documento: '123456789123',
      controlador: 'José da Silva'
    }, {})
  }
}
