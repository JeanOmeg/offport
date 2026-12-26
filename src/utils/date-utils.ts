export function dataLocalHojeISO (): string {
  const agora = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`
}

export function dataHoraLocalAtual (): string {
  const agora = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}T${pad(agora.getHours())}:${pad(agora.getMinutes())}`
}

export function paraDatetimeLocal (valor?: string | null): string {
  if (!valor) return ''
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(valor) && !valor.endsWith('Z')) {
    return valor.slice(0, 16)
  }
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatarDataHoraBr (valor?: string | null): string {
  if (!valor) return '—'
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return String(valor)
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function formatarDataBr (valor?: string | null): string {
  if (!valor) return '—'
  const texto = String(valor).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [ano, mes, dia] = texto.split('-')
    return `${dia}/${mes}/${ano}`
  }
  const d = new Date(texto)
  if (Number.isNaN(d.getTime())) return texto
  return d.toLocaleDateString('pt-BR')
}

export function compararDatas (a?: string | null, b?: string | null): number {
  const ts_a = a ? (Date.parse(a) || 0) : 0
  const ts_b = b ? (Date.parse(b) || 0) : 0
  return ts_a - ts_b
}
