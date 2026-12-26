const bcrypt = require('bcrypt')
require('dotenv').config()

async function hashSenhaPadraoJs () {
  const senha_padrao = process.env.SENHA_PADRAO || '123456'
  const salt_num = Number(process.env.SALT)
  const salt = Number.isInteger(salt_num) && salt_num >= 4 && salt_num <= 14 ? salt_num : 10
  return await bcrypt.hash(senha_padrao, salt)
}

module.exports = { hashSenhaPadraoJs }
