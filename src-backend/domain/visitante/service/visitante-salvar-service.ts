import { IVisitante } from '../../../interfaces/visitante/visitante-interface'
import { VisitanteSchema } from '../../../schemas/visitante/visitante-schema'

export async function visitanteSalvarService (visitante_schema: VisitanteSchema, dados_criacao: IVisitante): Promise<IVisitante> {
  if (!dados_criacao?.nome || !String(dados_criacao.nome).trim()) {
    throw new Error('Preencha o nome do visitante')
  }
  if (!dados_criacao?.documento || !String(dados_criacao.documento).trim()) {
    throw new Error('Preencha o documento do visitante')
  }
  if (!dados_criacao?.contato || !String(dados_criacao.contato).trim()) {
    throw new Error('Preencha o telefone do visitante')
  }
  if (!dados_criacao?.morador || !String(dados_criacao.morador).trim()) {
    throw new Error('Informe o morador responsável pela autorização')
  }
  if (!dados_criacao?.controlador || !String(dados_criacao.controlador).trim()) {
    throw new Error('Informe o controlador responsável')
  }

  if (dados_criacao.id && Number(dados_criacao.id) > 0) {
    return await visitante_schema.editarVisitante(dados_criacao)
  }
  return await visitante_schema.salvarVisitante(dados_criacao)
}
