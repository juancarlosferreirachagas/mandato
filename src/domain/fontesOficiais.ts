/**
 * ============================================================================
 * CATÁLOGO DE FONTES OFICIAIS, DOCUMENTOS ESTRUTURAIS E BLINDAGEM METODOLÓGICA
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Centraliza todas as URLs oficiais (.gov.br / .leg.br), as peças estruturais
 * do orçamento municipal (PPA, LDO, LOA, Lei Orgânica e Regimento Interno),
 * geradores de links para PNCP e CEIS/CNEP e regras metodológicas.
 * ============================================================================
 */

import {
  QTD_DECRETOS,
  QTD_DIARIOS_EXECUTIVO,
  QTD_DIARIOS_LEGISLATIVO,
  QTD_LEIS_SANCIONADAS,
  QTD_PDFS_EXECUTIVO,
} from './plataforma';
import {
  DOCS_INSTITUCIONAIS_LEGISLATIVO,
  LEIS_MUNICIPAIS_SANCIONADAS_REAIS,
} from './diariosCatalogoReal';
import { RESUMO_CONEXOES_OFICIAIS } from '@/database/resumoConexoesOficiais';

export const URLS_VERIFICACAO_OFICIAL = {
  domGuarulhos: 'https://diariooficial.guarulhos.sp.gov.br',
  portalTransparenciaGuarulhos: 'https://portaltransparencia.guarulhos.sp.gov.br',
  licitacoesGuarulhos: 'https://www.guarulhos.sp.gov.br/licitacoes',
  ouvidoriaEsicGuarulhos: 'https://www.guarulhos.sp.gov.br/ouvidoria',
  dolCamaraGuarulhos: 'https://www.guarulhos.sp.leg.br/dol',
  pncp: 'https://pncp.gov.br',
  tceSpInstitucional: 'https://www.tce.sp.gov.br',
  tceSpGuarulhos: 'https://transparencia.tce.sp.gov.br/municipio/guarulhos',
  siconfiTesouro: 'https://siconfi.tesouro.gov.br/siconfi/pages/public/consulta_finbra/finbra_list.jsf',
  ceisCnepSancoes: 'https://portaldatransparencia.gov.br/sancoes',
  fnsSaude: 'https://consultafns.saude.gov.br',
  tseDivulgaCand: 'https://divulgacandcontas.tse.jus.br/divulga/#/municipios/2024/2045202024/64777/candidatos',
  receitaCnpjOficial: 'https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp',
} as const;

export interface OrigemOficialCatalogada {
  id: string;
  sigla: string;
  nome: string;
  esfera: 'Municipal' | 'Estadual' | 'Federal';
  statusIntegracao: 'INDEXADO_NA_BASE' | 'CONFERENCIA_DIRETA';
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
    statusIntegracao: 'INDEXADO_NA_BASE',
    descricaoCurta:
      'Decretos orçamentários (créditos suplementares e remanejamentos), leis sancionadas (incluindo PPA, LDO e LOA), portarias e extratos de contratos.',
    escopoIndexado: `${QTD_DIARIOS_EXECUTIVO} edições · ${QTD_PDFS_EXECUTIVO} PDFs validados com SHA-256 · ${QTD_DECRETOS} decretos · ${QTD_LEIS_SANCIONADAS} leis`,
    url: URLS_VERIFICACAO_OFICIAL.domGuarulhos,
    urlExibicao: 'diariooficial.guarulhos.sp.gov.br',
  },
  {
    id: 'transparencia-gru',
    sigla: 'Transparência GRU',
    nome: 'Portal da Transparência de Guarulhos (despesas, receitas CSV e licitações)',
    esfera: 'Municipal',
    statusIntegracao: 'CONFERENCIA_DIRETA',
    descricaoCurta:
      'Consulta pública municipal de empenhos, liquidações, pagamentos, contratos, editais de licitação, folha salarial e arrecadação em CSV.',
    escopoIndexado: 'Validação cruzada por nº de empenho, contrato, processo SEI e CNPJ',
    url: URLS_VERIFICACAO_OFICIAL.portalTransparenciaGuarulhos,
    urlExibicao: 'portaltransparencia.guarulhos.sp.gov.br',
    urlSecundaria: {
      rotulo: 'Editais e Licitações',
      url: URLS_VERIFICACAO_OFICIAL.licitacoesGuarulhos,
    },
  },
  {
    id: 'dol',
    sigla: 'DOL-CMG',
    nome: 'Diário Oficial do Legislativo (Câmara Municipal de Guarulhos)',
    esfera: 'Municipal',
    statusIntegracao: 'INDEXADO_NA_BASE',
    descricaoCurta:
      'Pautas, atas de sessões, projetos de lei, autógrafos, decretos legislativos, Lei Orgânica e Regimento Interno da 19ª Legislatura.',
    escopoIndexado: `${QTD_DIARIOS_LEGISLATIVO} edições catalogadas + ${DOCS_INSTITUCIONAIS_LEGISLATIVO.length} diplomas normativos com SHA-256`,
    url: URLS_VERIFICACAO_OFICIAL.dolCamaraGuarulhos,
    urlExibicao: 'guarulhos.sp.leg.br/dol',
  },
  {
    id: 'tcesp',
    sigla: 'TCE-SP',
    nome: 'TCE-SP (Tribunal de Contas do Estado de São Paulo)',
    esfera: 'Estadual',
    statusIntegracao: 'INDEXADO_NA_BASE',
    descricaoCurta:
      'Pacotes oficiais Audesp de despesas liquidadas/pagas (classificadas por Função de Governo Portaria 42/99) e receitas arrecadadas.',
    escopoIndexado: `${(RESUMO_CONEXOES_OFICIAIS.totalPagamentos2025 + RESUMO_CONEXOES_OFICIAIS.totalPagamentos2026).toLocaleString('pt-BR')} pagamentos · ${RESUMO_CONEXOES_OFICIAIS.totalCredoresUnicos.toLocaleString('pt-BR')} recebedores`,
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
    statusIntegracao: 'CONFERENCIA_DIRETA',
    descricaoCurta:
      'Repositório nacional obrigatório da Nova Lei de Licitações (Lei 14.133/2021) para editais, atas de registro de preços, dispensas e contratos.',
    escopoIndexado: 'Atalho direto por CNPJ em todas as fichas de fornecedores',
    url: URLS_VERIFICACAO_OFICIAL.pncp,
    urlExibicao: 'pncp.gov.br',
  },
  {
    id: 'ceis-cnep',
    sigla: 'CEIS / CNEP',
    nome: 'CEIS/CNEP (Empresas punidas — Portal da Transparência Federal)',
    esfera: 'Federal',
    statusIntegracao: 'CONFERENCIA_DIRETA',
    descricaoCurta:
      'Cadastros nacionais mantidos pela CGU com empresas declaradas inidôneas, suspensas (CEIS) ou punidas pela Lei Anticorrupção (CNEP).',
    escopoIndexado: 'Checagem direta em 1 clique por CNPJ em cada empresa',
    url: URLS_VERIFICACAO_OFICIAL.ceisCnepSancoes,
    urlExibicao: 'portaldatransparencia.gov.br/sancoes',
  },
  {
    id: 'siconfi-lrf',
    sigla: 'SICONFI / LRF',
    nome: 'SICONFI — Tesouro Nacional (Relatórios Fiscais RREO e RGF)',
    esfera: 'Federal',
    statusIntegracao: 'CONFERENCIA_DIRETA',
    descricaoCurta:
      'Declarações contábeis oficiais da Lei de Responsabilidade Fiscal (limites de despesa com pessoal, dívida consolidada, restos a pagar e mínimos de Saúde/Educação).',
    escopoIndexado: 'Conferência contábil bimestral (RREO) e quadrimestral (RGF) de Guarulhos (IBGE 3518800)',
    url: URLS_VERIFICACAO_OFICIAL.siconfiTesouro,
    urlExibicao: 'siconfi.tesouro.gov.br',
    urlSecundaria: {
      rotulo: 'Repasses SUS (FNS)',
      url: URLS_VERIFICACAO_OFICIAL.fnsSaude,
    },
  },
  {
    id: 'esic-lai',
    sigla: 'e-SIC / LAI',
    nome: 'Ouvidoria e Pedido de Informação (Lei Federal nº 12.527/2011)',
    esfera: 'Municipal',
    statusIntegracao: 'CONFERENCIA_DIRETA',
    descricaoCurta:
      'Canal oficial para qualquer cidadão solicitar cópia integral de processos SEI, notas fiscais, medições de obras e pareceres técnicos.',
    escopoIndexado: 'Use o nº do Empenho, CNPJ ou Processo SEI copiado nos nossos cards',
    url: URLS_VERIFICACAO_OFICIAL.ouvidoriaEsicGuarulhos,
    urlExibicao: 'guarulhos.sp.gov.br/ouvidoria',
  },
];

export interface DocumentoEstruturalAuditado {
  id: string;
  sigla: string;
  titulo: string;
  dataBr: string;
  descricao: string;
  pdfUrl: string;
  sha256: string | null;
}

/**
 * Peças orçamentárias constitucionais (PPA, LDO e LOA) e diplomas fundamentais
 * já presentes e validados com SHA-256 no acervo oficial da plataforma.
 */
export function obterDocumentosEstruturaisAuditados(): DocumentoEstruturalAuditado[] {
  const acharLei = (num: string) => LEIS_MUNICIPAIS_SANCIONADAS_REAIS.find((l) => l.numero === num);
  const loa26 = acharLei('8464');
  const ppa2629 = acharLei('8462');
  const ldo26 = acharLei('8360');
  const ldo27 = acharLei('8538');

  const docs: DocumentoEstruturalAuditado[] = [];

  if (loa26) {
    docs.push({
      id: 'loa-2026',
      sigla: 'LOA 2026 · Lei nº 8.464/2025',
      titulo: 'Lei Orçamentária Anual de 2026',
      dataBr: loa26.dataBr,
      descricao:
        'Estima a receita e fixa a despesa de Guarulhos para 2026, definindo o limite legal de créditos suplementares por decreto.',
      pdfUrl: loa26.pdfUrl,
      sha256: loa26.sha256Pdf,
    });
  }

  if (ppa2629) {
    docs.push({
      id: 'ppa-2026-2029',
      sigla: 'PPA 2026–2029 · Lei nº 8.462/2025',
      titulo: 'Plano Plurianual de Guarulhos (2026 a 2029)',
      dataBr: ppa2629.dataBr,
      descricao: 'Planejamento estratégico de médio prazo com programas, metas físicas e investimentos da cidade para 4 anos.',
      pdfUrl: ppa2629.pdfUrl,
      sha256: ppa2629.sha256Pdf,
    });
  }

  if (ldo26) {
    docs.push({
      id: 'ldo-2026',
      sigla: 'LDO 2026 · Lei nº 8.360/2025',
      titulo: 'Lei de Diretrizes Orçamentárias de 2026',
      dataBr: ldo26.dataBr,
      descricao: 'Regras de equilíbrio fiscal, metas de resultado primário e prioridades para elaboração e execução da LOA 2026.',
      pdfUrl: ldo26.pdfUrl,
      sha256: ldo26.sha256Pdf,
    });
  }

  if (ldo27) {
    docs.push({
      id: 'ldo-2027',
      sigla: 'LDO 2027 · Lei nº 8.538/2026',
      titulo: 'Lei de Diretrizes Orçamentárias de 2027',
      dataBr: ldo27.dataBr,
      descricao: 'Metas e prioridades fiscais aprovadas em 2026 para orientar o próximo orçamento municipal (exercício 2027).',
      pdfUrl: ldo27.pdfUrl,
      sha256: ldo27.sha256Pdf,
    });
  }

  for (const d of DOCS_INSTITUCIONAIS_LEGISLATIVO.slice(0, 2)) {
    docs.push({
      id: d.id,
      sigla: 'Diploma Normativo · CMG',
      titulo: d.titulo,
      dataBr: 'Vigente',
      descricao: 'Texto normativo estrutural publicado pela Câmara Municipal de Guarulhos e validado com hash SHA-256.',
      pdfUrl: d.url,
      sha256: d.sha256 ?? null,
    });
  }

  return docs;
}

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
