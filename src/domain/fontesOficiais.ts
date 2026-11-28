/**
 * ============================================================================
 * CATÁLOGO DE FONTES OFICIAIS, LINKS DE CHECAGEM E BLINDAGEM METODOLÓGICA
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Centraliza todas as URLs oficiais (.gov.br / .leg.br), geradores de links
 * para PNCP e CEIS/CNEP, regras de distinção entre órgãos públicos/folha e
 * empresas/entidades externas, e notas metodológicas.
 * ============================================================================
 */

import {
  QTD_DECRETOS,
  QTD_DIARIOS_EXECUTIVO,
  QTD_DIARIOS_LEGISLATIVO,
  QTD_LEIS_SANCIONADAS,
  QTD_PDFS_EXECUTIVO,
} from './plataforma';
import { RESUMO_CONEXOES_OFICIAIS } from '@/database/resumoConexoesOficiais';

export const URLS_VERIFICACAO_OFICIAL = {
  domGuarulhos: 'https://diariooficial.guarulhos.sp.gov.br',
  portalTransparenciaGuarulhos: 'https://portaltransparencia.guarulhos.sp.gov.br',
  dolCamaraGuarulhos: 'https://www.guarulhos.sp.leg.br/dol',
  pncp: 'https://pncp.gov.br',
  tceSpInstitucional: 'https://www.tce.sp.gov.br',
  tceSpGuarulhos: 'https://transparencia.tce.sp.gov.br/municipio/guarulhos',
  ceisCnepSancoes: 'https://portaldatransparencia.gov.br/sancoes',
  tseDivulgaCand: 'https://divulgacandcontas.tse.jus.br/divulga/#/municipios/2024/2045202024/64777/candidatos',
  receitaCnpjOficial: 'https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp',
} as const;

export interface OrigemOficialCatalogada {
  id: string;
  sigla: string;
  nome: string;
  esfera: 'Municipal' | 'Estadual' | 'Federal';
  descricaoCurta: string;
  escopoIndexado: string;
  url: string;
  urlExibicao: string;
  urlSecundaria?: { rotulo: string; url: string };
}

export const ORIGENS_OFICIAIS_CATALOGADAS: OrigemOficialCatalogada[] = [
  {
    id: 'dom',
    sigla: 'DOM-GRU',
    nome: 'Diário Oficial do Município (DOM)',
    esfera: 'Municipal',
    descricaoCurta:
      'Decretos orçamentários (créditos suplementares e remanejamentos), leis sancionadas, portarias e extratos de contratos.',
    escopoIndexado: `${QTD_DIARIOS_EXECUTIVO} edições · ${QTD_PDFS_EXECUTIVO} PDFs validados com SHA-256 · ${QTD_DECRETOS} decretos · ${QTD_LEIS_SANCIONADAS} leis`,
    url: URLS_VERIFICACAO_OFICIAL.domGuarulhos,
    urlExibicao: 'diariooficial.guarulhos.sp.gov.br',
  },
  {
    id: 'transparencia-gru',
    sigla: 'Transparência GRU',
    nome: 'Portal da Transparência de Guarulhos (despesas e receitas CSV)',
    esfera: 'Municipal',
    descricaoCurta:
      'Consulta pública municipal de empenhos, liquidações, pagamentos, contratos, folha salarial e arrecadação em formato aberto (CSV).',
    escopoIndexado: 'Validação cruzada por nº de empenho, contrato, processo administrativo e CNPJ',
    url: URLS_VERIFICACAO_OFICIAL.portalTransparenciaGuarulhos,
    urlExibicao: 'portaltransparencia.guarulhos.sp.gov.br',
  },
  {
    id: 'dol',
    sigla: 'DOL-CMG',
    nome: 'Diário Oficial do Legislativo (Câmara Municipal de Guarulhos)',
    esfera: 'Municipal',
    descricaoCurta:
      'Pautas, atas de sessões, projetos de lei, autógrafos, decretos legislativos e atos oficiais da 19ª Legislatura.',
    escopoIndexado: `${QTD_DIARIOS_LEGISLATIVO} edições catalogadas (nº 1 a nº 140) + diplomas normativos`,
    url: URLS_VERIFICACAO_OFICIAL.dolCamaraGuarulhos,
    urlExibicao: 'guarulhos.sp.leg.br/dol',
  },
  {
    id: 'tcesp',
    sigla: 'TCE-SP',
    nome: 'TCE-SP (Tribunal de Contas do Estado de São Paulo)',
    esfera: 'Estadual',
    descricaoCurta:
      'Pacotes oficiais Audesp de despesas liquidadas/pagas e receitas arrecadadas por Prefeitura, Câmara Municipal e IPREM.',
    escopoIndexado: `${(RESUMO_CONEXOES_OFICIAIS.totalPagamentos2025 + RESUMO_CONEXOES_OFICIAIS.totalPagamentos2026).toLocaleString('pt-BR')} pagamentos · ${RESUMO_CONEXOES_OFICIAIS.totalCredoresUnicos.toLocaleString('pt-BR')} recebedores (2025 + Jan–Set/2026)`,
    url: URLS_VERIFICACAO_OFICIAL.tceSpInstitucional,
    urlExibicao: 'tce.sp.gov.br',
    urlSecundaria: {
      rotulo: 'Painel Guarulhos no TCE-SP',
      url: URLS_VERIFICACAO_OFICIAL.tceSpGuarulhos,
    },
  },
  {
    id: 'pncp',
    sigla: 'PNCP',
    nome: 'PNCP (Portal Nacional de Contratações Públicas)',
    esfera: 'Federal',
    descricaoCurta:
      'Repositório nacional obrigatório da Nova Lei de Licitações (Lei 14.133/2021) para editais, atas, dispensas e contratos.',
    escopoIndexado: 'Conferência externa direta por CNPJ do fornecedor ou termo do contrato',
    url: URLS_VERIFICACAO_OFICIAL.pncp,
    urlExibicao: 'pncp.gov.br',
  },
  {
    id: 'ceis-cnep',
    sigla: 'CEIS / CNEP',
    nome: 'CEIS/CNEP (Empresas punidas — Portal da Transparência Federal)',
    esfera: 'Federal',
    descricaoCurta:
      'Cadastros nacionais mantidos pela CGU com empresas declaradas inidôneas, suspensas (CEIS) ou punidas pela Lei Anticorrupção (CNEP).',
    escopoIndexado: 'Checagem direta em 1 clique por CNPJ em cada ficha de empresa',
    url: URLS_VERIFICACAO_OFICIAL.ceisCnepSancoes,
    urlExibicao: 'portaldatransparencia.gov.br/sancoes',
  },
];

export const NOTA_EDITORIAL_TRANSPARENCIA =
  'Sinal de alerta em dado público não equivale a condenação; é transparência ativa e convite à verificação.';

export const NOTA_METODOLOGICA_GCM =
  'Nota metodológica: a folha salarial centralizada dos guardas civis municipais é contabilizada na Secretaria de Gestão; este card soma os gastos diretos de custeio, viaturas, equipamentos e Defesa Civil.';

/** Verifica se o nome da área corresponde a Segurança & Guarda Civil (GCM). */
export function ehAreaSegurancaGcm(area: string | null | undefined): boolean {
  const s = String(area ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return s.includes('seguranca') || s.includes('guarda civil') || s.includes('gcm');
}

/**
 * Identifica órgãos públicos internos, folha salarial centralizada, autarquias
 * previdenciárias, tribunais (precatórios) e entes estatais de arrecadação/repasse,
 * permitindo ao cidadão isolar empresas privadas, cooperativas e OSs/OSCs.
 */
export function ehOrgaoPublicoOuFolha(
  credor: string | null | undefined,
  cnpj?: string | null,
  repasseInterno?: boolean
): boolean {
  if (repasseInterno) return true;
  const dig = String(cnpj ?? '').replace(/\D/g, '');
  if (
    dig.startsWith('46319000') || // CNPJ base Município de Guarulhos e Secretarias
    dig === '49811037000199' || // Câmara Municipal de Guarulhos
    dig === '52373396000116' || // IPREM Guarulhos
    dig.startsWith('29979036') || // INSS
    dig === '51174001000193' // Tribunal de Justiça de SP (Precatórios)
  ) {
    return true;
  }

  const n = String(credor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();

  return (
    n.startsWith('SECRETARIA ') ||
    n.startsWith('PREFEITURA ') ||
    n.startsWith('CAMARA MUNICIPAL') ||
    n.startsWith('COORDENADORIA MUNICIPAL') ||
    n.startsWith('FUNDO MUNICIPAL') ||
    n.includes('INSTITUTO DE PREVID') ||
    n.includes('INSTITUTO NACIONAL DO SEGURO SOCIAL') ||
    n === 'INSS' ||
    n.includes('SAO PAULO PREVIDENCIA') ||
    n.includes('SP PREVCOM') ||
    n.includes('TRIBUNAL DE JUSTICA') ||
    n.includes('TRIBUNAL REGIONAL DO TRABALHO') ||
    n.includes('TESOURO NACIONAL') ||
    n.includes('MINISTERIO DA FAZENDA') ||
    n.includes('SECRETARIA DA FAZENDA') ||
    n.includes('CORPO DE BOMBEIROS DA POLICIA MILITAR') ||
    n.includes('POLICIA MILITAR DO ESTADO') ||
    n.includes('DEPARTAMENTO ESTADUAL DE TRANSITO') ||
    n.includes('FAZENDA DO ESTADO DE SAO PAULO')
  );
}

/** Gera link direto de pesquisa no PNCP pelo CNPJ (14 dígitos) ou razão social. */
export function urlBuscaPncp(cnpjOuTermo?: string | null): string {
  const limpo = String(cnpjOuTermo ?? '').replace(/\D/g, '');
  if (limpo.length === 14) {
    return `https://pncp.gov.br/app/contratos?q=${limpo}`;
  }
  const termo = String(cnpjOuTermo ?? '').trim();
  return termo ? `https://pncp.gov.br/app/editais?q=${encodeURIComponent(termo)}` : URLS_VERIFICACAO_OFICIAL.pncp;
}

/** Gera link direto para checagem de sanções CEIS/CNEP no Portal da Transparência Federal. */
export function urlSancoesCeisCnep(cnpj?: string | null): string {
  const limpo = String(cnpj ?? '').replace(/\D/g, '');
  if (limpo.length === 14) {
    return `https://portaldatransparencia.gov.br/sancoes/consulta?cpfCnpj=${limpo}&ordenarPor=nomeSancionado&direcao=asc`;
  }
  return URLS_VERIFICACAO_OFICIAL.ceisCnepSancoes;
}
