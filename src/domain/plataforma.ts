/**
 * ============================================================================
 * FATOS CONSOLIDADOS DA PLATAFORMA — FISCALIZA GUARULHOS
 * ============================================================================
 * Usa `CONTADORES_OFICIAIS` (~3 KB) para manter o carregamento inicial no
 * celular ultraleve, sem baixar os 3,5 MB do acervo completo de diários na Home.
 * ============================================================================
 */

import { CONTADORES_OFICIAIS } from '@/database/contadoresOficiais';

export const PLATAFORMA = {
  nome: 'Fiscaliza Guarulhos',
  municipio: 'Guarulhos',
  ibge: '3518800',
  populacao: 1_291_771,
  populacaoRotulo: '1,29 milhão',
  vereadores: 34,
  siteUrl: 'https://fiscalizaguarulhos.vercel.app',
  siteHost: 'fiscalizaguarulhos.vercel.app',
} as const;

export const VERSAO_DADOS_PUBLICOS = CONTADORES_OFICIAIS.versaoDados;
export const QTD_DECRETOS = CONTADORES_OFICIAIS.qtdDecretos;
export const QTD_DECRETOS_SUPLEMENTARES = CONTADORES_OFICIAIS.qtdDecretosSuplementares;
export const QTD_DECRETOS_REMANEJAMENTO = CONTADORES_OFICIAIS.qtdDecretosRemanejamento;
export const QTD_DIARIOS_EXECUTIVO = CONTADORES_OFICIAIS.qtdDiariosExecutivo;
export const QTD_PDFS_EXECUTIVO = CONTADORES_OFICIAIS.qtdPdfsExecutivo;
export const QTD_DIARIOS_LEGISLATIVO = CONTADORES_OFICIAIS.qtdDiariosLegislativo;
export const QTD_DIARIOS = QTD_DIARIOS_EXECUTIVO + QTD_DIARIOS_LEGISLATIVO;
export const QTD_LEIS_SANCIONADAS = CONTADORES_OFICIAIS.qtdLeisSancionadas;
export const QTD_EXTRATOS_CONTRATOS = CONTADORES_OFICIAIS.qtdExtratosContratos;
export const QTD_DOCS_INSTITUCIONAIS_LEG = CONTADORES_OFICIAIS.qtdDocsInstitucionaisLeg;
export const TAMANHO_ACERVO_MB = CONTADORES_OFICIAIS.tamanhoAcervoMb;
export const PAGINAS_EXECUTIVO_TOTAL = CONTADORES_OFICIAIS.paginasExecutivoTotal;
export const RESUMO_ACERVO_LEVE = CONTADORES_OFICIAIS.resumoAcervo;

export const LINKS_OFICIAIS = {
  tce: 'https://transparencia.tce.sp.gov.br/municipio/guarulhos',
  diarioOficial: 'https://www.guarulhos.sp.gov.br/diario-oficial/pesquisar_diario.php',
  diarioExecutivoCalendario: 'https://diariooficial.guarulhos.sp.gov.br/index.php',
  diarioLegislativo: 'https://www.guarulhos.sp.leg.br/dol',
  prefeitura: 'https://www.guarulhos.sp.gov.br',
  camara: 'https://www.guarulhos.sp.leg.br/vereadores',
  camaraAtividade: 'https://www.guarulhos.sp.leg.br/documentos/tipo:legislativo-2/subtipo:projeto-de-lei-20',
  tse: 'https://divulgacandcontas.tse.jus.br/divulga/#/municipios/2024/2045202024/64777/candidatos',
  ibge: 'https://cidades.ibge.gov.br/brasil/sp/guarulhos/panorama',
} as const;

export function urlConsultaCnpj(cnpj?: string | null): string | null {
  const limpo = (cnpj ?? '').replace(/\D/g, '');
  if (limpo.length !== 14) return null;
  return `https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp?cnpj=${limpo}`;
}
