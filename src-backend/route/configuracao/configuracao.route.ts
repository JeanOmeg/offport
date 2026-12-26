import { Router } from 'express'
import nodemailer from 'nodemailer'
import { db } from '../../util/db'
import { ConfiguracaoModel } from '../../models/configuracao/configuracao-model'
import { CondominioModel } from '../../models/condominio/condominio-model'
import { UsuarioModel } from '../../models/usuario/usuario-model'
import { VisitanteModel } from '../../models/visitante/visitante-model'
import { MoradorModel } from '../../models/morador/morador-model'
import { PrestadorServicoModel } from '../../models/prestador-servico/prestador-servico-model'
import { RecebidoModel } from '../../models/recebido/recebido-model'
import { ReservaModel } from '../../models/reserva/reserva-model'
import { GaragemModel } from '../../models/garagem/garagem-model'
import { OcorrenciaModel } from '../../models/ocorrencia/ocorrencia-model'
import { autenticarMiddleware, autorizarPerfisMiddleware } from '../../middlewares/auth-middleware'

const configuracao = Router()

async function obterOuCriarConfiguracao () {
  let config = await ConfiguracaoModel.findOne({ raw: true })
  if (!config) {
    const criada = await ConfiguracaoModel.create({
      nome_portaria: 'Portaria Principal',
      exigir_documento_visitante: true,
      tempo_alerta_horas: 12,
      areas_comuns: 'Salão de Festas, Churrasqueira, Quadra Poliesportiva, Espaço Gourmet',
      tema_padrao: 'claro',
      smtp_port: 587,
      smtp_secure: false,
      data_criacao: new Date().toISOString()
    })
    config = criada.get ? criada.get({ plain: true }) : criada
  }
  return config
}

function sanitizarConfiguracao (config: any) {
  const copia = { ...config }
  const tem_senha = Boolean(copia.smtp_pass)
  delete copia.smtp_pass
  copia.smtp_pass_configurada = tem_senha
  return copia
}

async function gerarDadosBackup () {
  const [visitantes, moradores, prestadores, recebidos, reservas, garagens, ocorrencias, config] = await Promise.all([
    VisitanteModel.findAll({ raw: true }),
    MoradorModel.findAll({ raw: true }),
    PrestadorServicoModel.findAll({ raw: true }),
    RecebidoModel.findAll({ raw: true }),
    ReservaModel.findAll({ raw: true }),
    GaragemModel.findAll({ raw: true }),
    OcorrenciaModel.findAll({ raw: true }),
    obterOuCriarConfiguracao()
  ])
  return {
    exportado_em: new Date().toISOString(),
    configuracao: sanitizarConfiguracao(config),
    visitantes,
    moradores,
    prestadores,
    recebidos,
    reservas,
    garagens,
    ocorrencias
  }
}

configuracao.get('/configuracao', autenticarMiddleware, async (_req, res) => {
  try {
    const config = await obterOuCriarConfiguracao()
    return res.status(200).json(sanitizarConfiguracao(config))
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao carregar configurações' })
  }
})

configuracao.put('/configuracao', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  try {
    const atual = await obterOuCriarConfiguracao()
    const payload: Record<string, any> = {
      nome_portaria: String(req.body.nome_portaria || atual.nome_portaria).trim(),
      exigir_documento_visitante: Boolean(req.body.exigir_documento_visitante),
      tempo_alerta_horas: Number(req.body.tempo_alerta_horas) || 12,
      areas_comuns: String(req.body.areas_comuns || atual.areas_comuns).trim(),
      tema_padrao: String(req.body.tema_padrao || atual.tema_padrao).trim(),
      email_backup_destino: req.body.email_backup_destino !== undefined ? String(req.body.email_backup_destino || '').trim() : atual.email_backup_destino,
      smtp_host: req.body.smtp_host !== undefined ? String(req.body.smtp_host || '').trim() : atual.smtp_host,
      smtp_port: req.body.smtp_port !== undefined ? Number(req.body.smtp_port) || 587 : atual.smtp_port,
      smtp_secure: req.body.smtp_secure !== undefined ? Boolean(req.body.smtp_secure) : atual.smtp_secure,
      smtp_user: req.body.smtp_user !== undefined ? String(req.body.smtp_user || '').trim() : atual.smtp_user,
      data_edicao: new Date().toISOString()
    }

    if (req.body.smtp_pass && String(req.body.smtp_pass).trim()) {
      payload.smtp_pass = String(req.body.smtp_pass).trim()
    }

    await ConfiguracaoModel.update(payload, { where: { id: atual.id } })
    const atualizada = await ConfiguracaoModel.findByPk(atual.id, { raw: true })
    return res.status(200).json(sanitizarConfiguracao(atualizada))
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao salvar configurações' })
  }
})

configuracao.get('/configuracao/backup', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (_req, res) => {
  try {
    const backup = await gerarDadosBackup()
    return res.status(200).json(backup)
  } catch (error: any) {
    return res.status(500).json({ erro: error?.message || 'Erro ao gerar backup' })
  }
})

configuracao.post('/configuracao/backup/enviar-email', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req: any, res) => {
  try {
    const config = await obterOuCriarConfiguracao()
    if (!config.smtp_host || !config.smtp_user || !config.smtp_pass) {
      return res.status(400).json({ erro: 'Configure os dados SMTP (servidor, usuário e senha) antes de enviar o backup por e-mail.' })
    }

    let destino = String(req.body?.email_destino || config.email_backup_destino || '').trim()
    if (!destino) {
      const condominio = await CondominioModel.findOne({ raw: true })
      destino = condominio?.email_sindico || ''
    }
    if (!destino) {
      const usuario = await UsuarioModel.findByPk(Number(req.usuario?.id_usuario), { raw: true })
      destino = usuario?.email || ''
    }
    if (!destino) {
      return res.status(400).json({ erro: 'Informe o e-mail de destino do síndico nas configurações.' })
    }

    const backup = await gerarDadosBackup()
    const data_arquivo = new Date().toISOString().slice(0, 10)
    const data_br = new Date().toLocaleString('pt-BR')

    const transporter = nodemailer.createTransport({
      host: config.smtp_host,
      port: Number(config.smtp_port) || 587,
      secure: Boolean(config.smtp_secure),
      auth: {
        user: config.smtp_user,
        pass: config.smtp_pass
      },
      connectionTimeout: 10000
    })

    await transporter.sendMail({
      from: `"offPort — ${config.nome_portaria}" <${config.smtp_user}>`,
      to: destino,
      subject: `offPort — Backup do Condomínio (${data_arquivo})`,
      text: [
        `Backup automático/manual gerado pelo offPort em ${data_br}.`,
        '',
        'Resumo dos registros incluídos no anexo:',
        `- Visitantes: ${backup.visitantes.length}`,
        `- Moradores: ${backup.moradores.length}`,
        `- Prestadores de Serviço: ${backup.prestadores.length}`,
        `- Recebidos: ${backup.recebidos.length}`,
        `- Reservas: ${backup.reservas.length}`,
        `- Vagas de Garagem: ${backup.garagens.length}`,
        `- Ocorrências: ${backup.ocorrencias.length}`,
        '',
        'Para restaurar, acesse Configurações > Importar backup no offPort e selecione o arquivo JSON em anexo.'
      ].join('\n'),
      attachments: [
        {
          filename: `offport-backup-${data_arquivo}.json`,
          content: JSON.stringify(backup, null, 2),
          contentType: 'application/json'
        }
      ]
    })

    return res.status(200).json({ ok: true, destino })
  } catch (error: any) {
    const codigo = error?.code || ''
    if (['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(codigo)) {
      return res.status(503).json({ erro: 'Sem conexão com a internet ou servidor SMTP inacessível.' })
    }
    return res.status(400).json({ erro: error?.message || 'Erro ao enviar backup por e-mail' })
  }
})

configuracao.post('/configuracao/restaurar', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  try {
    const backup = req.body
    if (!backup || typeof backup !== 'object') {
      return res.status(400).json({ erro: 'Arquivo de backup inválido' })
    }

    const chaves_tabelas: Array<{ chave: string; model: any }> = [
      { chave: 'visitantes', model: VisitanteModel },
      { chave: 'moradores', model: MoradorModel },
      { chave: 'prestadores', model: PrestadorServicoModel },
      { chave: 'recebidos', model: RecebidoModel },
      { chave: 'reservas', model: ReservaModel },
      { chave: 'garagens', model: GaragemModel },
      { chave: 'ocorrencias', model: OcorrenciaModel }
    ]

    const tem_dados = chaves_tabelas.some(({ chave }) => Array.isArray(backup[chave])) || Boolean(backup.configuracao)
    if (!tem_dados) {
      return res.status(400).json({ erro: 'O JSON não contém dados reconhecidos de backup do offPort' })
    }

    const resumo: Record<string, number> = {}

    await db.transaction(async (transaction: any) => {
      for (const { chave, model } of chaves_tabelas) {
        if (Array.isArray(backup[chave])) {
          await model.destroy({ where: {}, transaction })
          if (backup[chave].length > 0) {
            await model.bulkCreate(backup[chave], { transaction })
          }
          resumo[chave] = backup[chave].length
        }
      }

      if (backup.configuracao && typeof backup.configuracao === 'object') {
        const atual = await obterOuCriarConfiguracao()
        await ConfiguracaoModel.update(
          {
            nome_portaria: String(backup.configuracao.nome_portaria || atual.nome_portaria).trim(),
            exigir_documento_visitante: Boolean(backup.configuracao.exigir_documento_visitante),
            tempo_alerta_horas: Number(backup.configuracao.tempo_alerta_horas) || 12,
            areas_comuns: String(backup.configuracao.areas_comuns || atual.areas_comuns).trim(),
            tema_padrao: String(backup.configuracao.tema_padrao || atual.tema_padrao).trim(),
            data_edicao: new Date().toISOString()
          },
          { where: { id: atual.id }, transaction }
        )
      }
    })

    return res.status(200).json({ ok: true, resumo })
  } catch (error: any) {
    return res.status(400).json({ erro: error?.message || 'Erro ao restaurar backup' })
  }
})

export default configuracao
