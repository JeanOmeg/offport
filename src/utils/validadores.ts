const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const REGEX_PLACA = /^[A-Z]{3}-?\d{4}$|^[A-Z]{3}\d[A-Z]\d{2}$/

export function regraObrigatorio (mensagem = 'Campo obrigatório') {
  return (val: unknown) => (val !== undefined && val !== null && String(val).trim().length > 0) || mensagem
}

export function regraEmail (obrigatorio = false) {
  return (val: unknown) => {
    const texto = String(val ?? '').trim()
    if (!texto) {
      return !obrigatorio || 'Informe o e-mail'
    }
    return REGEX_EMAIL.test(texto) || 'E-mail inválido'
  }
}

export function regraInteiroPositivo (obrigatorio = false, mensagem = 'Informe um número inteiro positivo', max?: number) {
  return (val: unknown) => {
    const texto = String(val ?? '').trim()
    if (!texto) {
      return !obrigatorio || mensagem
    }
    const num = Number(texto)
    if (!Number.isInteger(num) || num <= 0 || (max !== undefined && num > max)) {
      return mensagem
    }
    return true
  }
}

export function regraPlacaOpcional () {
  return (val: unknown) => {
    const texto = String(val ?? '').trim().toUpperCase()
    if (!texto) return true
    return REGEX_PLACA.test(texto) || 'Placa inválida (ex: ABC-1234 ou ABC1D23)'
  }
}

export function regraSenhaMinima (min = 6, obrigatorio = true) {
  return (val: unknown) => {
    const texto = String(val ?? '')
    if (!texto) {
      return !obrigatorio || `A senha deve ter pelo menos ${min} caracteres`
    }
    return texto.length >= min || `Mínimo ${min} caracteres`
  }
}

export function formatarTelefone (valor?: string | null): string {
  if (!valor) return '—'
  const digitos = String(valor).replace(/\D/g, '')
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
  }
  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  }
  return String(valor)
}

export function mascaraTelefoneDinamica (valor?: string | null): string {
  const digitos = String(valor ?? '').replace(/\D/g, '')
  return digitos.length > 10 ? '(##) #####-####' : '(##) ####-#####'
}
