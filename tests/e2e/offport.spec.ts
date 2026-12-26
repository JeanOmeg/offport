import { test, expect, Page } from '@playwright/test'
import bcrypt from 'bcrypt'
import sqlite3 from 'sqlite3'
import path from 'path'

const API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:8080'
const DB_PATH = process.env.DB_STORAGE_PATH || path.resolve(process.cwd(), 'db.sqlite')
const E2E_ADMIN_LOGIN = 'e2e_sindico_tmp'
const E2E_ADMIN_PASS = 'e2e123456'
const E2E_CTRL_LOGIN = 'e2e_ctrl_tmp'
const E2E_CTRL_PASS = 'ctrl123456'

function executarSql (sql: string, params: any[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH)
    db.run(sql, params, (err) => {
      db.close()
      if (err) reject(err)
      else resolve()
    })
  })
}

async function irParaRota (page: Page, rota: string) {
  const usa_hash = page.url().includes('/#/')
  await page.goto(usa_hash ? `/#${rota}` : rota)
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
    const hashAdmin = await bcrypt.hash(E2E_ADMIN_PASS, 10)
    const hashCtrl = await bcrypt.hash(E2E_CTRL_PASS, 10)

    await executarSql('DELETE FROM login WHERE login IN (?, ?)', [E2E_ADMIN_LOGIN, E2E_CTRL_LOGIN])
    await executarSql('DELETE FROM usuario WHERE login IN (?, ?)', [E2E_ADMIN_LOGIN, E2E_CTRL_LOGIN])

    await executarSql(
      `INSERT INTO usuario (id_tipo_usuario, nome, login, senha, email, telefone, endereco, bairro, cidade, funcao, turno, empresa, observacao, token_version, data_criacao)
       VALUES (2, 'Síndico E2E', ?, ?, 'e2e_sindico@teste.com', '41900001111', 'Rua E2E, 1', 'Centro', 'Curitiba', 'Síndico', 'Comercial', 'Condomínio', '', 1, ?)`,
      [E2E_ADMIN_LOGIN, hashAdmin, new Date().toISOString()]
    )

    await executarSql(
      `INSERT INTO usuario (id_tipo_usuario, nome, login, senha, email, telefone, endereco, bairro, cidade, funcao, turno, empresa, observacao, token_version, data_criacao)
       VALUES (1, 'Controlador E2E', ?, ?, 'e2e_ctrl@teste.com', '41900002222', 'Rua E2E, 2', 'Centro', 'Curitiba', 'Controlador de Acesso', 'Noturno', 'Condomínio', '', 1, ?)`,
      [E2E_CTRL_LOGIN, hashCtrl, new Date().toISOString()]
    )
  })

  test.afterAll(async () => {
    await executarSql('DELETE FROM login WHERE login IN (?, ?)', [E2E_ADMIN_LOGIN, E2E_CTRL_LOGIN])
    await executarSql('DELETE FROM usuario WHERE login IN (?, ?)', [E2E_ADMIN_LOGIN, E2E_CTRL_LOGIN])
  })

  test('1. Guardas de rota, proteção da API sem auth e página 404', async ({ page, request }) => {
    const respUsuario = await request.get(`${API_URL}/usuario`)
    expect(respUsuario.status()).toBe(401)

    const respVisitante = await request.get(`${API_URL}/visitante`)
    expect(respVisitante.status()).toBe(401)

    const respLogout = await request.post(`${API_URL}/logout`)
    expect(respLogout.status()).toBe(401)

    await page.goto('/visitantes')
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible()

    await page.locator('input[autocomplete="username"]').fill(E2E_ADMIN_LOGIN)
    await page.locator('input[autocomplete="current-password"]').fill('senha-errada')
    await page.locator('button[type="submit"]').click()
    await expect(page.getByText(/Login ou senha inválidos|Confira seu Login/i)).toBeVisible()
  })

  test('2. RBAC completo (Controlador bloqueado em rotas admin, URL direta e API 403)', async ({ page, request }) => {
    const loginResp = await request.post(`${API_URL}/login`, {
      data: { login: E2E_CTRL_LOGIN, senha: E2E_CTRL_PASS }
    })
    expect(loginResp.status()).toBe(200)
    const loginBody = await loginResp.json()
    expect(loginBody.token).toBeTruthy()

    const headers = { Authorization: `Bearer ${loginBody.token}` }

    expect((await request.get(`${API_URL}/usuario`, { headers })).status()).toBe(403)
    expect((await request.put(`${API_URL}/condominio/1`, { headers, data: { nome: 'Hack' } })).status()).toBe(403)
    expect((await request.put(`${API_URL}/configuracao`, { headers, data: { nome_portaria: 'Hack' } })).status()).toBe(403)
    expect((await request.post(`${API_URL}/configuracao/restaurar`, { headers, data: {} })).status()).toBe(403)

    // GET /configuracao não expõe metadados SMTP ao Controlador
    const cfgResp = await request.get(`${API_URL}/configuracao`, { headers })
    expect(cfgResp.status()).toBe(200)
    const cfgJson = await cfgResp.json()
    expect(cfgJson.smtp_host).toBeUndefined()
    expect(cfgJson.smtp_user).toBeUndefined()

    await fazerLogin(page, E2E_CTRL_LOGIN, E2E_CTRL_PASS)
    await expect(page.locator('.q-drawer').getByText('Controladores')).toHaveCount(0)
    await expect(page.locator('.q-drawer').getByText('Configurações')).toHaveCount(0)
    await expect(page.locator('.q-drawer').getByText('Condomínio')).toBeVisible()

    // Tentativa de acesso direto via URL a /controladores redireciona para /dashboard
    await irParaRota(page, '/controladores')
    await expect(page).toHaveURL(/dashboard/)

    // Controlador visualiza Condomínio em modo somente leitura
    await page.locator('.q-drawer').getByText('Condomínio').click()
    await expect(page).toHaveURL(/condominio/)
    await expect(page.getByText('Somente leitura')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Salvar dados do condomínio' })).toHaveCount(0)

    // Página 404 redireciona usuário logado para /dashboard
    await irParaRota(page, '/pagina-inexistente-e2e')
    await expect(page.getByText('Página não encontrada')).toBeVisible()
    await page.getByRole('link', { name: 'Voltar ao início' }).click()
    await expect(page).toHaveURL(/dashboard/)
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

  test('4. Controladores — CRUD real, alteração/reset temporário de senha e API sem hash', async ({ page, request }) => {
    const sufixo = Date.now()
    const loginTeste = `ctrl_${sufixo}`
    const telefoneUnico = `419${String(sufixo).slice(-8)}`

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

    await page.getByRole('button', { name: 'Novo Controlador' }).click()
    const modal = page.locator('.q-dialog')
    await modal.getByLabel('Nome *').fill(`Porteiro E2E ${sufixo}`)
    await modal.getByLabel('Login *').fill(loginTeste)
    await modal.getByLabel('E-mail *').fill(`${loginTeste}@teste.com`)
    await modal.getByLabel('Telefone *').fill(telefoneUnico)
    await modal.getByLabel('Senha *').fill('123456')
    await modal.getByLabel('Empresa *').fill('Condomínio E2E')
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

    // Síndico gera senha temporária aleatória para o controlador
    await linha.locator('button[aria-label="Resetar senha do controlador"]').click()
    await page.getByRole('button', { name: 'Resetar senha', exact: true }).click()
    const notifReset = page.locator('.q-notification__message', { hasText: /Nova senha temporária/i }).first()
    await expect(notifReset).toBeVisible()
    const textoReset = (await notifReset.textContent()) || ''
    const matchSenha = textoReset.match(/"([^"]+)"/)
    expect(matchSenha).toBeTruthy()

    const loginSenhaTemp = await request.post(`${API_URL}/login`, {
      data: { login: loginTeste, senha: matchSenha![1] }
    })
    expect(loginSenhaTemp.status()).toBe(200)

    await linha.locator('button[aria-label="Excluir controlador"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(page.getByText('Usuário excluído com sucesso!')).toBeVisible()
    await expect(linha).toHaveCount(0)
  })

  test('5. Moradores e Prestadores — CRUD completo e busca por apartamento', async ({ page }) => {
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
    await modal.getByLabel('Apartamento').fill('709')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(page.getByText('Prestador salvo com sucesso!')).toBeVisible()

    // Valida busca por número de apartamento
    await page.getByPlaceholder(/Buscar por nome/).fill('709')
    const linhaPrest = page.locator('tbody tr', { hasText: nomePrestador })
    await expect(linhaPrest).toBeVisible()
    await linhaPrest.locator('button[aria-label="Registrar saída do prestador"]').click()
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await expect(linhaPrest.getByText('Finalizado')).toBeVisible()

    await linhaPrest.locator('button[aria-label="Excluir prestador"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaPrest).toHaveCount(0)
  })

  test('6. Condomínio, Dark Mode, Sidebar recolhida persistente entre rotas e Logout', async ({ page }) => {
    await fazerLogin(page, E2E_ADMIN_LOGIN, E2E_ADMIN_PASS)

    // Sidebar recolhida deve persistir ao navegar entre rotas (layout pai único)
    await page.locator('button[aria-label="Alternar menu lateral"]').click()
    await expect(page.locator('.q-drawer')).toHaveClass(/q-drawer--mini/)

    await page.locator('.q-drawer').getByRole('link', { name: /Condomínio/i }).or(page.locator('.q-drawer a[href*="condominio"]')).first().click()
    await expect(page).toHaveURL(/condominio/)
    await expect(page.locator('.q-drawer')).toHaveClass(/q-drawer--mini/)
    await expect(page.getByLabel('Nome do Condomínio *')).toHaveValue(/Condomínio/i)

    // Expandir novamente
    await page.locator('button[aria-label="Alternar menu lateral"]').click()

    await page.locator('button[aria-label="Alternar tema claro e escuro"]').click()
    await expect(page.locator('body')).toHaveClass(/body--dark/)
    await page.locator('button[aria-label="Alternar tema claro e escuro"]').click()
    await expect(page.locator('body')).toHaveClass(/body--light/)

    await page.locator('button[aria-label="Sair do sistema"]').click()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible()

    const tokenPosLogout = await page.evaluate(() => localStorage.getItem('token'))
    const logadoPosLogout = await page.evaluate(() => localStorage.getItem('logado'))
    expect(tokenPosLogout).toBeNull()
    expect(logadoPosLogout).toBeNull()
  })

  test('7. Recebidos, Reservas (com bloqueio de conflito), Garagem, Ocorrências, Perfil e Configurações', async ({ page }) => {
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

    // Reservas + validação de conflito
    await page.locator('.q-drawer').getByText('Reservas').click()
    await expect(page).toHaveURL(/reservas/)
    await page.getByRole('button', { name: 'Nova Reserva' }).click()
    await modal.getByLabel('Morador *').fill(`Morador Res ${sufixo}`)
    await modal.getByLabel('Apartamento *').fill('202')
    await modal.getByLabel('Data *').fill('2027-05-15')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    const linhaRes = page.locator('tbody tr', { hasText: `Morador Res ${sufixo}` })
    await expect(linhaRes).toBeVisible()
    await expect(linhaRes.getByText('15/05/2027')).toBeVisible()

    // Tentar criar conflito na mesma área/data/horário
    await page.getByRole('button', { name: 'Nova Reserva' }).click()
    await modal.getByLabel('Morador *').fill('Morador Conflito')
    await modal.getByLabel('Apartamento *').fill('203')
    await modal.getByLabel('Data *').fill('2027-05-15')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(page.getByText(/Já existe uma reserva ativa/i)).toBeVisible()
    await modal.getByRole('button', { name: 'Cancelar', exact: true }).click()

    await linhaRes.locator('button[aria-label="Excluir reserva"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaRes).toHaveCount(0)

    // Garagem
    await page.locator('.q-drawer').getByText('Garagem').click()
    await expect(page).toHaveURL(/garagem/)
    await page.getByRole('button', { name: 'Nova Vaga' }).click()
    await modal.getByLabel('Vaga *').fill(`G-${String(sufixo).slice(-4)}`)
    await modal.getByLabel('Placa').fill('abc1d23')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    const linhaGar = page.locator('tbody tr', { hasText: `G-${String(sufixo).slice(-4)}` })
    await expect(linhaGar).toBeVisible()
    await expect(linhaGar.getByText('ABC1D23')).toBeVisible()
    await linhaGar.locator('button[aria-label="Excluir vaga"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaGar).toHaveCount(0)

    // Ocorrências + busca por apartamento
    await page.locator('.q-drawer').getByText('Ocorrências').click()
    await expect(page).toHaveURL(/ocorrencias/)
    await page.getByRole('button', { name: 'Nova Ocorrência' }).click()
    await modal.getByLabel('Título *').fill(`Ocorrência E2E ${sufixo}`)
    await modal.getByLabel('Apartamento (opcional)').fill('808')
    await modal.getByLabel('Descrição *').fill('Lâmpada queimada no hall')
    await modal.getByRole('button', { name: 'Salvar', exact: true }).click()
    await page.getByPlaceholder(/Buscar por título/).fill('808')
    const linhaOc = page.locator('tbody tr', { hasText: `Ocorrência E2E ${sufixo}` })
    await expect(linhaOc).toBeVisible()
    await linhaOc.locator('button[aria-label="Resolver ocorrência"]').click()
    await page.getByRole('button', { name: 'Marcar resolvida', exact: true }).click()
    await expect(linhaOc.getByText('Resolvida')).toBeVisible()
    await linhaOc.locator('button[aria-label="Excluir ocorrência"]').click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(linhaOc).toHaveCount(0)

    // Perfil (edição + atualização reativa no header)
    await page.locator('.q-drawer').getByText('Perfil').click()
    await expect(page).toHaveURL(/perfil/)
    await expect(page.getByLabel('Login')).toHaveValue(E2E_ADMIN_LOGIN)
    await page.getByLabel('Nome *').fill('Síndico E2E Atualizado')
    await page.getByRole('button', { name: 'Salvar perfil' }).click()
    await expect(page.getByText('Perfil atualizado com sucesso!')).toBeVisible()
    await expect(page.locator('.q-header')).toContainText('Síndico E2E Atualizado')

    // Configurações + Exportar/Importar Backup
    await page.locator('.q-drawer').getByText('Configurações').click()
    await expect(page).toHaveURL(/configuracoes/)
    await expect(page.getByLabel('Nome da Portaria *')).toBeVisible()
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
