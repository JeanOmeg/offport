import { test, expect, Page } from '@playwright/test'
import bcrypt from 'bcrypt'
import sqlite3 from 'sqlite3'
import path from 'path'

const API_URL = 'http://127.0.0.1:8080'
const E2E_ADMIN_LOGIN = 'e2e_sindico_tmp'
const E2E_ADMIN_PASS = 'e2e123456'

function executarSql (sql: string, params: any[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(path.resolve(process.cwd(), 'db.sqlite'))
    db.run(sql, params, (err) => {
      db.close()
      if (err) reject(err)
      else resolve()
    })
  })
}

async function fazerLogin (page: Page, login: string, senha: string) {
  await page.goto('/')
  await page.locator('input[autocomplete="username"]').fill(login)
  await page.locator('input[autocomplete="current-password"]').fill(senha)
  await page.locator('button[type="submit"]').click()
  await expect(page).toHaveURL(/dashboard/, { timeout: 15000 })
}

test.describe('offPort — Suíte E2E Completa', () => {
  test.beforeAll(async () => {
    const hash = await bcrypt.hash(E2E_ADMIN_PASS, 10)
    await executarSql('DELETE FROM usuario WHERE login = ?', [E2E_ADMIN_LOGIN])
    await executarSql(
      `INSERT INTO usuario (id_tipo_usuario, nome, login, senha, email, telefone, endereco, bairro, cidade, funcao, turno, empresa, observacao, data_criacao)
       VALUES (2, 'Síndico E2E', ?, ?, 'e2e_sindico@teste.com', '41900001111', 'Rua E2E, 1', 'Centro', 'Curitiba', 'Síndico', 'Comercial', 'Condomínio', '', ?)`,
      [E2E_ADMIN_LOGIN, hash, new Date().toISOString()]
    )
  })

  test.afterAll(async () => {
    await executarSql('DELETE FROM login WHERE login = ?', [E2E_ADMIN_LOGIN])
    await executarSql('DELETE FROM usuario WHERE login = ?', [E2E_ADMIN_LOGIN])
  })

  test('1. Guardas de rota e proteção da API sem autenticação', async ({ page, request }) => {
    const respUsuario = await request.get(`${API_URL}/usuario`)
    expect(respUsuario.status()).toBe(401)

    const respVisitante = await request.get(`${API_URL}/visitante`)
    expect(respVisitante.status()).toBe(401)

    await page.goto('/#/visitantes')
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible()

    await page.locator('input[autocomplete="username"]').fill(E2E_ADMIN_LOGIN)
    await page.locator('input[autocomplete="current-password"]').fill('senha-errada')
    await page.locator('button[type="submit"]').click()
    await expect(page.getByText('Confira seu Login e/ou Senha!')).toBeVisible()
  })

  test('2. Controle de perfil (Controlador não acessa /usuario nem vê Administração)', async ({ page, request }) => {
    const loginResp = await request.post(`${API_URL}/login`, {
      data: { login: 'joseporteiro', senha: '123456' }
    })
    expect(loginResp.status()).toBe(200)
    const loginBody = await loginResp.json()
    expect(loginBody.token).toBeTruthy()

    const forbiddenResp = await request.get(`${API_URL}/usuario`, {
      headers: { Authorization: `Bearer ${loginBody.token}` }
    })
    expect(forbiddenResp.status()).toBe(403)

    await fazerLogin(page, 'joseporteiro', '123456')
    await expect(page.locator('.q-drawer').getByText('Controladores')).toHaveCount(0)
    await expect(page.locator('.q-drawer').getByText('Condomínio')).toBeVisible()

    // Controlador pode visualizar Condomínio em modo somente leitura, mas não salvar
    await page.locator('.q-drawer').getByText('Condomínio').click()
    await expect(page).toHaveURL(/condominio/)
    await expect(page.getByText('Somente leitura')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Salvar dados do condomínio' })).toHaveCount(0)
  })

  test('3. Visitantes — CRUD completo, registro de saída, busca rápida e exclusão', async ({ page }) => {
    const nomeTeste = `Visitante E2E ${Date.now()}`

    await fazerLogin(page, E2E_ADMIN_LOGIN, E2E_ADMIN_PASS)
    await page.locator('.q-drawer').getByText('Visitantes').click()
    await expect(page).toHaveURL(/visitantes/)

    await page.getByRole('button', { name: 'Novo Visitante' }).click()
    const modal = page.locator('.q-dialog')
    await modal.getByLabel('Nome *').fill(nomeTeste)
    await modal.getByLabel('Documento (RG/CPF) *').fill('9988776655')
    await modal.getByLabel('Telefone *').fill('41999887766')
    await modal.getByLabel('Apartamento').fill('305')
    await modal.getByLabel('Bloco').fill('C')
    await modal.getByLabel('Autorizado por (Morador) *').fill('Morador Teste')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()

    await expect(page.getByText('Visitante salvo com sucesso!')).toBeVisible()

    await page.getByPlaceholder(/Busca rápida/).fill(nomeTeste)
    const linha = page.locator('tbody tr', { hasText: nomeTeste })
    await expect(linha).toBeVisible()
    await expect(linha.getByText('No condomínio')).toBeVisible()

    await linha.locator('button[aria-label="Registrar saída do visitante"]').click()
    await page.getByRole('button', { name: 'Confirmar saída', exact: true }).click()
    await expect(page.getByText('Saída registrada com sucesso!')).toBeVisible()
    await expect(linha.getByText('Saiu')).toBeVisible()

    await linha.locator('button[aria-label="Editar visitante"]').click()
    await modal.getByLabel('Bloco').fill('D')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(page.getByText('Visitante salvo com sucesso!')).toBeVisible()
    await expect(linha.getByText('Apto 305 · Bl. D')).toBeVisible()

    await linha.locator('button[aria-label="Excluir visitante"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(page.getByText('Visitante deletado com sucesso!')).toBeVisible()
    await expect(linha).toHaveCount(0)
  })

  test('4. Controladores — CRUD real, alteração de senha e API sem hash de senha', async ({ page, request }) => {
    const sufixo = Date.now()
    const loginTeste = `ctrl_${sufixo}`

    await fazerLogin(page, E2E_ADMIN_LOGIN, E2E_ADMIN_PASS)

    const token = await page.evaluate(() => localStorage.getItem('token')?.replace(/^__q_strn\|/, ''))
    const respUsers = await request.get(`${API_URL}/usuario`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    expect(respUsers.status()).toBe(200)
    const users = await respUsers.json()
    expect(users.length).toBeGreaterThan(0)
    expect(users[0].senha).toBeUndefined()

    await page.locator('.q-drawer').getByText('Controladores').click()
    await expect(page).toHaveURL(/controladores/)
    await expect(page.getByRole('button', { name: 'Alterar minha senha' })).toBeVisible()

    await page.getByRole('button', { name: 'Novo Controlador' }).click()
    const modal = page.locator('.q-dialog')
    await modal.getByLabel('Nome *').fill(`Porteiro E2E ${sufixo}`)
    await modal.getByLabel('Login *').fill(loginTeste)
    await modal.getByLabel('E-mail *').fill(`${loginTeste}@teste.com`)
    await modal.getByLabel('Telefone *').fill(`419${String(sufixo).slice(-8)}`)
    await modal.getByLabel('Senha *').fill('123456')
    await modal.getByLabel('Endereço *').fill('Rua Teste, 100')
    await modal.getByLabel('Bairro *').fill('Centro')
    await modal.getByLabel('Cidade *').fill('Curitiba')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()

    await expect(page.getByText('Usuário salvo com sucesso!')).toBeVisible()
    const linha = page.locator('tbody tr', { hasText: loginTeste })
    await expect(linha).toBeVisible()

    // Síndico altera a senha do controlador
    await linha.locator('button[aria-label="Alterar senha do controlador"]').click()
    await modal.getByLabel('Nova senha *', { exact: true }).fill('novaSenha99')
    await modal.getByLabel('Confirmar nova senha *', { exact: true }).fill('novaSenha99')
    await modal.getByRole('button', { name: 'Salvar nova senha', exact: true }).click()
    await expect(page.getByText(/alterada com sucesso/i)).toBeVisible()

    const loginNovaSenha = await request.post(`${API_URL}/login`, {
      data: { login: loginTeste, senha: 'novaSenha99' }
    })
    expect(loginNovaSenha.status()).toBe(200)

    // Síndico reseta a senha do controlador para a senha padrão
    await linha.locator('button[aria-label="Resetar senha do controlador"]').click()
    await page.getByRole('button', { name: 'Resetar senha', exact: true }).click()
    await expect(page.getByText(/resetada para/i)).toBeVisible()

    const loginSenhaPadrao = await request.post(`${API_URL}/login`, {
      data: { login: loginTeste, senha: '123456' }
    })
    expect(loginSenhaPadrao.status()).toBe(200)

    await linha.locator('button[aria-label="Excluir controlador"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(page.getByText('Usuário excluído com sucesso!')).toBeVisible()
    await expect(linha).toHaveCount(0)
  })

  test('5. Moradores e Prestadores — CRUD completo', async ({ page }) => {
    const sufixo = Date.now()
    const nomeMorador = `Morador E2E ${sufixo}`
    const nomePrestador = `Prestador E2E ${sufixo}`

    await fazerLogin(page, E2E_ADMIN_LOGIN, E2E_ADMIN_PASS)

    await page.locator('.q-drawer').getByText('Moradores').click()
    await expect(page).toHaveURL(/moradores/)
    await page.getByRole('button', { name: 'Novo Morador' }).click()
    const modal = page.locator('.q-dialog')
    await modal.getByLabel('Nome *').fill(nomeMorador)
    await modal.getByLabel('Apartamento *').fill('402')
    await modal.getByLabel('Bloco').fill('B')
    await modal.getByLabel('E-mail').fill(`morador_${sufixo}@teste.com`)
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(page.getByText('Morador salvo com sucesso!')).toBeVisible()

    const linhaMorador = page.locator('tbody tr', { hasText: nomeMorador })
    await expect(linhaMorador).toBeVisible()
    await linhaMorador.locator('button[aria-label="Excluir morador"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaMorador).toHaveCount(0)

    await page.locator('.q-drawer').getByText('Prestadores').click()
    await expect(page).toHaveURL(/prestadores/)
    await page.getByRole('button', { name: 'Novo Prestador' }).click()
    await modal.getByLabel('Nome *').fill(nomePrestador)
    await modal.getByLabel('Documento *').fill('44556677')
    await modal.getByLabel('Telefone *').fill('41988776655')
    await modal.getByLabel('Serviço *').fill('Manutenção Elétrica')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(page.getByText('Prestador salvo com sucesso!')).toBeVisible()

    const linhaPrest = page.locator('tbody tr', { hasText: nomePrestador })
    await expect(linhaPrest).toBeVisible()
    await linhaPrest.locator('button[aria-label="Registrar saída do prestador"]').click()
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await expect(linhaPrest.getByText('Finalizado')).toBeVisible()

    await linhaPrest.locator('button[aria-label="Excluir prestador"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaPrest).toHaveCount(0)
  })

  test('6. Condomínio em Administração, Dark Mode, Sidebar recolhida e Logout', async ({ page }) => {
    await fazerLogin(page, E2E_ADMIN_LOGIN, E2E_ADMIN_PASS)

    await page.locator('.q-drawer').getByText('Condomínio').click()
    await expect(page).toHaveURL(/condominio/)
    await expect(page.getByLabel('Nome do Condomínio')).toHaveValue(/Condomínio/i)
    await expect(page.getByText('Alterar minha senha')).toHaveCount(0)

    await page.locator('button[aria-label="Alternar tema claro e escuro"]').click()
    await expect(page.locator('body')).toHaveClass(/body--dark/)
    await page.locator('button[aria-label="Alternar tema claro e escuro"]').click()
    await expect(page.locator('body')).toHaveClass(/body--light/)

    await page.locator('button[aria-label="Alternar menu lateral"]').click()
    await expect(page.locator('.q-drawer')).toHaveClass(/q-drawer--mini/)

    await page.locator('button[aria-label="Sair do sistema"]').click()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible()

    const tokenPosLogout = await page.evaluate(() => localStorage.getItem('token'))
    const logadoPosLogout = await page.evaluate(() => localStorage.getItem('logado'))
    expect(tokenPosLogout).toBeNull()
    expect(logadoPosLogout).toBeNull()
  })

  test('7. Recebidos, Reservas, Garagem, Ocorrências, Perfil e Configurações', async ({ page }) => {
    const sufixo = Date.now()
    const modal = page.locator('.q-dialog')

    await fazerLogin(page, E2E_ADMIN_LOGIN, E2E_ADMIN_PASS)

    // Recebidos
    await page.locator('.q-drawer').getByText('Recebidos').click()
    await expect(page).toHaveURL(/recebidos/)
    await page.getByRole('button', { name: 'Novo Recebido' }).click()
    await modal.getByLabel('Destinatário *').fill(`Dest E2E ${sufixo}`)
    await modal.getByLabel('Apartamento *').fill('101')
    await modal.getByLabel('Descrição do volume *').fill('Caixa Mercado Livre')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    const linhaRec = page.locator('tbody tr', { hasText: `Dest E2E ${sufixo}` })
    await expect(linhaRec).toBeVisible()
    await linhaRec.locator('button[aria-label="Registrar retirada"]').click()
    await page.getByRole('button', { name: 'Confirmar retirada', exact: true }).click()
    await expect(linhaRec.getByText('Retirado')).toBeVisible()
    await linhaRec.locator('button[aria-label="Excluir recebido"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaRec).toHaveCount(0)

    // Reservas
    await page.locator('.q-drawer').getByText('Reservas').click()
    await expect(page).toHaveURL(/reservas/)
    await page.getByRole('button', { name: 'Nova Reserva' }).click()
    await modal.getByLabel('Morador *').fill(`Morador Res ${sufixo}`)
    await modal.getByLabel('Apartamento *').fill('202')
    await modal.getByLabel('Data *').fill('2027-05-15')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    const linhaRes = page.locator('tbody tr', { hasText: `Morador Res ${sufixo}` })
    await expect(linhaRes).toBeVisible()
    await linhaRes.locator('button[aria-label="Excluir reserva"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaRes).toHaveCount(0)

    // Garagem
    await page.locator('.q-drawer').getByText('Garagem').click()
    await expect(page).toHaveURL(/garagem/)
    await page.getByRole('button', { name: 'Nova Vaga' }).click()
    await modal.getByLabel('Vaga *').fill(`G-${String(sufixo).slice(-4)}`)
    await modal.getByLabel('Placa').fill('ABC1D23')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    const linhaGar = page.locator('tbody tr', { hasText: `G-${String(sufixo).slice(-4)}` })
    await expect(linhaGar).toBeVisible()
    await linhaGar.locator('button[aria-label="Excluir vaga"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaGar).toHaveCount(0)

    // Ocorrências
    await page.locator('.q-drawer').getByText('Ocorrências').click()
    await expect(page).toHaveURL(/ocorrencias/)
    await page.getByRole('button', { name: 'Nova Ocorrência' }).click()
    await modal.getByLabel('Título *').fill(`Ocorrência E2E ${sufixo}`)
    await modal.getByLabel('Descrição *').fill('Lâmpada queimada no hall')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    const linhaOc = page.locator('tbody tr', { hasText: `Ocorrência E2E ${sufixo}` })
    await expect(linhaOc).toBeVisible()
    await linhaOc.locator('button[aria-label="Resolver ocorrência"]').click()
    await page.getByRole('button', { name: 'Marcar resolvida', exact: true }).click()
    await expect(linhaOc.getByText('Resolvida')).toBeVisible()
    await linhaOc.locator('button[aria-label="Excluir ocorrência"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaOc).toHaveCount(0)

    // Perfil
    await page.locator('.q-drawer').getByText('Perfil').click()
    await expect(page).toHaveURL(/perfil/)
    await expect(page.getByLabel('Login')).toHaveValue(E2E_ADMIN_LOGIN)

    // Configurações + Exportar/Importar Backup
    await page.locator('.q-drawer').getByText('Configurações').click()
    await expect(page).toHaveURL(/configuracoes/)
    await expect(page.getByLabel('Nome da Portaria')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Exportar backup' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Importar backup' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enviar por e-mail' })).toBeVisible()
    await page.getByRole('button', { name: 'Salvar configurações' }).click()
    await expect(page.getByText('Configurações salvas com sucesso!')).toBeVisible()

    // Valida ciclo completo de backup e restauração via API (transacional)
    const token = await page.evaluate(() => localStorage.getItem('token')?.replace(/^__q_strn\|/, ''))
    const backupResp = await page.request.get(`${API_URL}/configuracao/backup`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    expect(backupResp.status()).toBe(200)
    const backupJson = await backupResp.json()

    const restoreResp = await page.request.post(`${API_URL}/configuracao/restaurar`, {
      headers: { Authorization: `Bearer ${token}` },
      data: backupJson
    })
    expect(restoreResp.status()).toBe(200)
    const restoreBody = await restoreResp.json()
    expect(restoreBody.ok).toBe(true)
  })
})
