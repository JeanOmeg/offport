export interface IVisitante {
  id?: number
  nome: string
  documento: string
  morador: string
  controlador: string
  contato: string
  apartamento?: number | null
  bloco?: string | null
  garagem?: string | null
  vaga?: string | null
  data_entrada: string
  data_saida?: string | null
  observacao?: string | null
  data_criacao?: string
  data_edicao?: string | null
}
