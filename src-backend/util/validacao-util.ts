import { AppError } from './app-error'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const REGEX_HORARIO = /^([01]\d|2[0-3]):[0-5]\d$/
const REGEX_DATA_SIMPLES = /^\d{4}-\d{2}-\d{2}$/
const REGEX_PLACA = /^[A-Z]{3}-?\d{4}$|^[A-Z]{3}\d[A-Z]\d{2}$/

export function validarIdPositivo (valor: unknown, mensagem = 'ID inválido.'): number {
  const num = Number(valor)
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, mensagem)
  }
  return num
}

export function sanitizarTexto (valor: unknown, max_len = 500): string {
  return String(valor ?? '').trim().slice(0, max_len)
}

export function sanitizarTextoOpcional (valor: unknown, max_len = 500): string | null {
  if (valor === undefined || valor === null) {
    return null
  }
  const limpo = String(valor).trim().slice(0, max_len)
  return limpo || null
}

export function validarTextoObrigatorio (valor: unknown, campo: string, max_len = 500): string {
  const limpo = sanitizarTexto(valor, max_len)
  if (!limpo) {
    throw new AppError(400, `${campo} é obrigatório.`)
  }
  return limpo
}

export function validarInteiroPositivo (
  valor: unknown,
  campo: string,
  obrigatorio = false,
  max?: number
): number | null {
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    if (obrigatorio) {
      throw new AppError(400, `${campo} é obrigatório.`)
    }
    return null
  }
  const num = Number(valor)
  if (!Number.isInteger(num) || num <= 0 || (max !== undefined && num > max)) {
    throw new AppError(400, `${campo} inválido.`)
  }
  return num
}

export function validarEmail (valor: unknown, obrigatorio = false, campo = 'E-mail'): string | null {
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    if (obrigatorio) {
      throw new AppError(400, `${campo} é obrigatório.`)
    }
    return null
  }
  const limpo = String(valor).trim()
  if (/[\r\n]/.test(limpo) || !REGEX_EMAIL.test(limpo)) {
    throw new AppError(400, `${campo} inválido.`)
  }
  return limpo
}

export function sanitizarHeaderEmail (valor: unknown): string {
  return String(valor ?? '').replace(/[\r\n"<>]/g, ' ').trim().slice(0, 120)
}

export function normalizarDataIso (
  valor: unknown,
  campo: string,
  obrigatorio = false
): string | null {
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    if (obrigatorio) {
      throw new AppError(400, `${campo} é obrigatório.`)
    }
    return null
  }
  const texto = String(valor).trim()
  if (REGEX_DATA_SIMPLES.test(texto)) {
    const [ano, mes, dia] = texto.split('-').map(Number)
    const d = new Date(Date.UTC(ano, mes - 1, dia))
    if (d.getUTCFullYear() !== ano || d.getUTCMonth() + 1 !== mes || d.getUTCDate() !== dia) {
      throw new AppError(400, `${campo} inválido.`)
    }
    return texto
  }
  const ts = Date.parse(texto)
  if (Number.isNaN(ts)) {
    throw new AppError(400, `${campo} inválido.`)
  }
  return new Date(ts).toISOString()
}

export function validarHorarioHHmm (valor: unknown, campo: string): string {
  const limpo = String(valor ?? '').trim()
  if (!REGEX_HORARIO.test(limpo)) {
    throw new AppError(400, `${campo} deve estar no formato HH:mm.`)
  }
  return limpo
}

export function validarPlacaOpcional (valor: unknown): string | null {
  const limpo = sanitizarTextoOpcional(valor, 12)
  if (!limpo) {
    return null
  }
  const normalizada = limpo.toUpperCase()
  if (!REGEX_PLACA.test(normalizada)) {
    throw new AppError(400, 'Placa de veículo inválida (use AAA-0000 ou padrão Mercosul AAA0A00).')
  }
  return normalizada
}

export function extrairPaginacao (query: any): { limit?: number; offset?: number } {
  const limite = Number(query?.limite)
  const pagina = Number(query?.pagina)
  if (Number.isInteger(limite) && limite > 0) {
    const limit_seguro = Math.min(limite, 200)
    const pagina_segura = Number.isInteger(pagina) && pagina > 0 ? pagina : 1
    return {
      limit: limit_seguro,
      offset: (pagina_segura - 1) * limit_seguro
    }
  }
  return {}
}
