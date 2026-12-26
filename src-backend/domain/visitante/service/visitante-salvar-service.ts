import { IVisitante } from '../../../interfaces/visitante/visitante-interface'
import { VisitanteSchema } from '../../../schemas/visitante/visitante-schema'
import { validarTextoObrigatorio } from '../../../util/validacao-util'

export async function visitanteSalvarService (visitante_schema: VisitanteSchema, dados_criacao: IVisitante): Promise<IVisitante> {
  validarTextoObrigatorio(dados_criacao?.nome, 'Nome do visitante', 150)
  validarTextoObrigatorio(dados_criacao?.documento, 'Documento do visitante', 40)
  validarTextoObrigatorio(dados_criacao?.contato, 'Telefone do visitante', 30)
  validarTextoObrigatorio(dados_criacao?.morador, 'Morador responsável', 150)
  validarTextoObrigatorio(dados_criacao?.controlador, 'Controlador responsável', 150)

  if (dados_criacao.id && Number(dados_criacao.id) > 0) {
    return await visitante_schema.editarVisitante(dados_criacao)
  }
  return await visitante_schema.salvarVisitante(dados_criacao)
}
