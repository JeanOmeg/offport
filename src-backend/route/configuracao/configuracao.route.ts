import { Router, Response } from 'express'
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
import {
  AuthenticatedRequest,
  autenticarMiddleware,
  autorizarPerfisMiddleware
} from '../../middlewares/auth-middleware'
import { criptografarTexto, descriptografarTexto } from '../../util/crypto-util'
import { AppError, tratarErroHttp } from '../../util/app-error'
import {
  sanitizarHeaderEmail,
  sanitizarTexto,
  sanitizarTextoOpcional,
  validarEmail,
  validarInteiroPositivo
} from '../../util/validacao-util'

const configuracao = Router()
const MAX_ITENS_BACKUP_TABELA = 10000

const CAMPOS_BACKUP: Record<string, string[]> = {
  visitantes: [
    'id', 'nome', 'documento', 'contato', 'morador',
    'apartamento', 'bloco', 'garagem', 'vaga', 'controlador',
    'data_entrada', 'data_saida', 'observacao', 'data_criacao', 'data_edicao'
  ],
  moradores: [
    'id', 'nome', 'apartamento', 'bloco', 'telefone', 'email',
    'garagem', 'vaga', 'observacao', 'data_criacao', 'data_edicao'
  ],
  prestadores: [
    'id', 'nome', 'documento', 'contato', 'servico',
    'empresa', 'apartamento', 'bloco', 'garagem', 'vaga',
    'data_entrada', 'data_saida', 'observacao', 'data_criacao', 'data_edicao'
  ],
  recebidos: [
    'id', 'destinatario', 'apartamento', 'bloco', 'descricao', 'codigo_rastreio',
    'entregador', 'recebido_por', 'status', 'retirado_por',
    'data_recebimento', 'data_retirada', 'observacao', 'data_criacao', 'data_edicao'
  ],
  reservas: [
    'id', 'area', 'morador', 'apartamento', 'bloco', 'data_reserva',
    'horario_inicio', 'horario_fim', 'status', 'observacao',
    'data_criacao', 'data_edicao'
  ],
  garagens: [
    'id', 'vaga', 'bloco', 'apartamento', 'morador', 'veiculo',
    'placa', 'tipo', 'status', 'observacao', 'data_criacao', 'data_edicao'
  ],
  ocorrencias: [
    'id', 'titulo', 'categoria', 'prioridade', 'apartamento', 'bloco',
    'registrado_por', 'status', 'descricao', 'resolucao', 'data_ocorrencia',
    'data_criacao', 'data_edicao'
  ]
}

function filtrarCamposPermitidos (item: any, campos: string[]): Record<string, any> {
  const resultado: Record<string, any> = {}
  if (!item || typeof item !== 'object') {
    return resultado
  }
  for (const campo of campos) {
    if (item[campo] !== undefined) {
      resultado[campo] = item[campo]
    }
  }
  if (!resultado.data_criacao) {
    resultado.data_criacao = new Date().toISOString()
  }
  return resultado
}

async function obterOuCriarConfiguracao (transaction?: any) {
  let config = await ConfiguracaoModel.findOne({ raw: true, transaction })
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
    }, { transaction })
    config = criada.get ? criada.get({ plain: true }) : criada
  }
  return config
}

function sanitizarConfiguracao (config: any, incluir_smtp = true) {
  const copia: Record<string, any> = {
    id: config.id,
    nome_portaria: config.nome_portaria,
    exigir_documento_visitante: Boolean(config.exigir_documento_visitante),
    tempo_alerta_horas: Number(config.tempo_alerta_horas) || 12,
    areas_comuns: config.areas_comuns,
    tema_padrao: config.tema_padrao,
    data_criacao: config.data_criacao,
    data_edicao: config.data_edicao
  }
  if (incluir_smtp) {
    copia.email_backup_destino = config.email_backup_destino || ''
    copia.smtp_host = config.smtp_host || ''
    copia.smtp_port = Number(config.smtp_port) || 587
    copia.smtp_secure = Boolean(config.smtp_secure)
    copia.smtp_user = config.smtp_user || ''
    copia.smtp_pass_configurada = Boolean(config.smtp_pass)
  }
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
    configuracao: sanitizarConfiguracao(config, false),
    visitantes,
    moradores,
    prestadores,
    recebidos,
    reservas,
    garagens,
    ocorrencias
  }
}

configuracao.get('/configuracao', autenticarMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const config = await obterOuCriarConfiguracao()
    const is_sindico = Number(req.usuario?.id_tipo_usuario) === 2
    return res.status(200).json(sanitizarConfiguracao(config, is_sindico))
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao carregar configurações.')
  }
})

configuracao.put('/configuracao', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const atual = await obterOuCriarConfiguracao()
    const tempo_alerta = req.body.tempo_alerta_horas !== undefined
      ? validarInteiroPositivo(req.body.tempo_alerta_horas, 'Tempo de alerta (horas)', true, 720)
      : Number(atual.tempo_alerta_horas) || 12
    const smtp_port = req.body.smtp_port !== undefined && String(req.body.smtp_port).trim() !== ''
      ? validarInteiroPositivo(req.body.smtp_port, 'Porta SMTP', false, 65535)
      : Number(atual.smtp_port) || 587
    const email_destino = req.body.email_backup_destino !== undefined
      ? validarEmail(req.body.email_backup_destino, false, 'E-mail de destino do backup')
      : atual.email_backup_destino

    const payload: Record<string, any> = {
      nome_portaria: sanitizarTexto(req.body.nome_portaria ?? atual.nome_portaria, 120) || 'Portaria Principal',
      exigir_documento_visitante: req.body.exigir_documento_visitante !== undefined
        ? Boolean(req.body.exigir_documento_visitante)
        : Boolean(atual.exigir_documento_visitante),
      tempo_alerta_horas: tempo_alerta,
      areas_comuns: sanitizarTexto(req.body.areas_comuns ?? atual.areas_comuns, 500) || atual.areas_comuns,
      tema_padrao: ['claro', 'escuro'].includes(String(req.body.tema_padrao || atual.tema_padrao).trim())
        ? String(req.body.tema_padrao || atual.tema_padrao).trim()
        : 'claro',
      email_backup_destino: email_destino || '',
      smtp_host: req.body.smtp_host !== undefined
        ? sanitizarTextoOpcional(req.body.smtp_host, 200) || ''
        : atual.smtp_host,
      smtp_port: smtp_port || 587,
      smtp_secure: req.body.smtp_secure !== undefined ? Boolean(req.body.smtp_secure) : Boolean(atual.smtp_secure),
      smtp_user: req.body.smtp_user !== undefined
        ? sanitizarTextoOpcional(req.body.smtp_user, 200) || ''
        : atual.smtp_user,
      data_edicao: new Date().toISOString()
    }

    if (req.body.smtp_pass && String(req.body.smtp_pass).trim()) {
      payload.smtp_pass = criptografarTexto(String(req.body.smtp_pass).trim())
    }

    await ConfiguracaoModel.update(payload, { where: { id: atual.id } })
    const atualizada = await ConfiguracaoModel.findByPk(atual.id, { raw: true })
    return res.status(200).json(sanitizarConfiguracao(atualizada, true))
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao salvar configurações.')
  }
})

configuracao.get('/configuracao/backup', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (_req, res) => {
  try {
    const backup = await gerarDadosBackup()
    return res.status(200).json(backup)
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao gerar backup.')
  }
})

configuracao.post('/configuracao/backup/enviar-email', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const config = await obterOuCriarConfiguracao()
    const smtp_pass_limpa = descriptografarTexto(String(config.smtp_pass || ''))
    if (!config.smtp_host || !config.smtp_user || !smtp_pass_limpa) {
      throw new AppError(400, 'Configure os dados SMTP (servidor, usuário e senha) antes de enviar o backup por e-mail.')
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
    const destino_validado = validarEmail(destino, true, 'E-mail de destino') as string
    const porta_smtp = validarInteiroPositivo(config.smtp_port || 587, 'Porta SMTP', true, 65535) as number
    const nome_remetente = sanitizarHeaderEmail(config.nome_portaria || 'Portaria Principal')

    const backup = await gerarDadosBackup()
    const data_arquivo = new Date().toISOString().slice(0, 10)
    const data_br = new Date().toLocaleString('pt-BR')

    const transporter = nodemailer.createTransport({
      host: String(config.smtp_host).trim(),
      port: porta_smtp,
      secure: Boolean(config.smtp_secure),
      auth: {
        user: String(config.smtp_user).trim(),
        pass: smtp_pass_limpa
      },
      connectionTimeout: 10000
    })

    await transporter.sendMail({
      from: `"offPort — ${nome_remetente}" <${String(config.smtp_user).trim()}>`,
      to: destino_validado,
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

    return res.status(200).json({ ok: true, destino: destino_validado })
  } catch (error: any) {
    const codigo = error?.code || ''
    if (['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(codigo)) {
      return res.status(503).json({ erro: 'Sem conexão com a internet ou servidor SMTP inacessível.' })
    }
    return tratarErroHttp(res, error, 'Erro ao enviar backup por e-mail.')
  }
})

configuracao.post('/configuracao/restaurar', autenticarMiddleware, autorizarPerfisMiddleware([2]), async (req, res) => {
  try {
    const backup = req.body
    if (!backup || typeof backup !== 'object' || Array.isArray(backup)) {
      throw new AppError(400, 'Arquivo de backup inválido.')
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
      throw new AppError(400, 'O JSON não contém dados reconhecidos de backup do offPort.')
    }

    const resumo: Record<string, number> = {}

    await db.transaction(async (transaction: any) => {
      for (const { chave, model } of chaves_tabelas) {
        if (Array.isArray(backup[chave])) {
          if (backup[chave].length > MAX_ITENS_BACKUP_TABELA) {
            throw new AppError(400, `Quantidade de registros em "${chave}" excede o limite permitido.`)
          }
          const campos = CAMPOS_BACKUP[chave]
          const registros_sanitizados = backup[chave].map((item: any) => filtrarCamposPermitidos(item, campos))
          await model.destroy({ where: {}, transaction })
          if (registros_sanitizados.length > 0) {
            await model.bulkCreate(registros_sanitizados, { transaction })
          }
          resumo[chave] = registros_sanitizados.length
        }
      }

      if (backup.configuracao && typeof backup.configuracao === 'object') {
        const atual = await obterOuCriarConfiguracao(transaction)
        const tempo_alerta = backup.configuracao.tempo_alerta_horas !== undefined
          ? validarInteiroPositivo(backup.configuracao.tempo_alerta_horas, 'Tempo de alerta', false, 720) || 12
          : atual.tempo_alerta_horas
        await ConfiguracaoModel.update(
          {
            nome_portaria: sanitizarTexto(backup.configuracao.nome_portaria || atual.nome_portaria, 120),
            exigir_documento_visitante: Boolean(backup.configuracao.exigir_documento_visitante),
            tempo_alerta_horas: tempo_alerta,
            areas_comuns: sanitizarTexto(backup.configuracao.areas_comuns || atual.areas_comuns, 500),
            tema_padrao: ['claro', 'escuro'].includes(String(backup.configuracao.tema_padrao || atual.tema_padrao).trim())
              ? String(backup.configuracao.tema_padrao || atual.tema_padrao).trim()
              : 'claro',
            data_edicao: new Date().toISOString()
          },
          { where: { id: atual.id }, transaction }
        )
      }
    })

    return res.status(200).json({ ok: true, resumo })
  } catch (error: any) {
    return tratarErroHttp(res, error, 'Erro ao restaurar backup.')
  }
})

export default configuracao
