/**
 * ============================================================================
 * SERVIÇO DE CONSULTA RECEITA FEDERAL (QSA E CNAE VIA BRASILAPI + CACHE 7 DIAS)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * - Consulta sob demanda `https://brasilapi.com.br/api/cnpj/v1/{cnpj}` apenas
 *   quando o usuário clica no botão.
 * - Cache persistente em `localStorage` com TTL de 7 dias para evitar limite
 *   de requisições (HTTP 429) e economizar franquia móvel.
 * - Deduplicação de chamadas simultâneas e fallback amigável.
 * ============================================================================
 */

const PREFIXO_CACHE = 'fg_rf_cnpj_v1_';
const TTL_SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;
const TIMEOUT_REQ_MS = 12_000;

export interface CnaeSecundarioRf {
  codigo: number;
  descricao: string;
}

export interface SocioQsaRf {
  nome_socio: string;
  qualificacao_socio: string;
  faixa_etaria: string | null;
  data_entrada_sociedade: string | null;
  identificador_de_socio?: number;
}

export interface DadosReceitaFederalCnpj {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  situacaoCadastral: string;
  ativa: boolean;
  dataSituacaoCadastral: string | null;
  dataAbertura: string | null;
  porte: string;
  naturezaJuridica: string | null;
  capitalSocial: number;
  municipio: string;
  uf: string;
  cnaePrincipal: { codigo: number; descricao: string } | null;
  cnaesSecundarios: CnaeSecundarioRf[];
  qsa: SocioQsaRf[];
  obtidoEmIso: string;
  origemCache: boolean;
  cacheExpiradoFallback?: boolean;
}

interface EnvelopeCacheRf {
  salvoEm: number;
  dados: Omit<DadosReceitaFederalCnpj, 'origemCache' | 'cacheExpiradoFallback'>;
}

export class ErroConsultaReceita extends Error {
  codigoHttp?: number;
  tipo: 'RATE_LIMIT' | 'NAO_ENCONTRADO' | 'CNPJ_INVALIDO' | 'REDE';

  constructor(
    mensagem: string,
    tipo: 'RATE_LIMIT' | 'NAO_ENCONTRADO' | 'CNPJ_INVALIDO' | 'REDE',
    codigoHttp?: number
  ) {
    super(mensagem);
    this.name = 'ErroConsultaReceita';
    this.tipo = tipo;
    this.codigoHttp = codigoHttp;
  }
}

const emAndamento = new Map<string, Promise<DadosReceitaFederalCnpj>>();

/** Extrai apenas os dígitos e valida se corresponde a um CNPJ de 14 dígitos. */
export function limparCnpj14(cnpj?: string | null): string | null {
  const limpo = String(cnpj ?? '').replace(/\D/g, '');
  if (limpo.length !== 14) return null;
  if (/^(\d)\1{13}$/.test(limpo)) return null;
  return limpo;
}

function normalizarPorte(porteRaw: unknown): string {
  const s = String(porteRaw ?? '').toUpperCase().trim();
  if (!s || s === 'NAO INFORMADO' || s === 'NÃO INFORMADO') return 'Demais';
  if (s.includes('MICRO EMPRESA') || s === 'ME' || s === '01') return 'ME (Microempresa)';
  if (s.includes('PEQUENO PORTE') || s === 'EPP' || s === '03') return 'EPP (Pequeno Porte)';
  if (s.includes('DEMAIS') || s === '05') return 'Demais (Médio/Grande Porte ou Entidade)';
  return String(porteRaw).trim();
}

function lerCacheLocal(cnpj: string): { valido: EnvelopeCacheRf | null; expirado: EnvelopeCacheRf | null } {
  try {
    const raw = window.localStorage.getItem(`${PREFIXO_CACHE}${cnpj}`);
    if (!raw) return { valido: null, expirado: null };
    const env = JSON.parse(raw) as EnvelopeCacheRf;
    if (!env || typeof env.salvoEm !== 'number' || !env.dados) {
      return { valido: null, expirado: null };
    }
    if (Date.now() - env.salvoEm <= TTL_SETE_DIAS_MS) {
      return { valido: env, expirado: null };
    }
    return { valido: null, expirado: env };
  } catch {
    return { valido: null, expirado: null };
  }
}

function gravarCacheLocal(
  cnpj: string,
  dados: Omit<DadosReceitaFederalCnpj, 'origemCache' | 'cacheExpiradoFallback'>
) {
  try {
    const env: EnvelopeCacheRf = { salvoEm: Date.now(), dados };
    window.localStorage.setItem(`${PREFIXO_CACHE}${cnpj}`, JSON.stringify(env));
  } catch {
    // Ignora quota excedida no navegador sem quebrar a experiência
  }
}

function mapearRespostaBrasilApi(cnpj: string, json: any): Omit<DadosReceitaFederalCnpj, 'origemCache' | 'cacheExpiradoFallback'> {
  const sitDesc = String(
    json.descricao_situacao_cadastral ??
      (json.situacao_cadastral === 2 ? 'ATIVA' : json.situacao_cadastral ?? 'NÃO INFORMADA')
  )
    .toUpperCase()
    .trim();

  const cnaeCod = Number(json.cnae_fiscal || 0);
  const cnaeDesc = String(json.cnae_fiscal_descricao ?? '').trim();

  const secRaw = Array.isArray(json.cnaes_secundarios) ? json.cnaes_secundarios : [];
  const cnaesSecundarios: CnaeSecundarioRf[] = secRaw
    .filter((c: any) => Number(c?.codigo) > 0 && String(c?.descricao ?? '').trim().length > 0)
    .map((c: any) => ({
      codigo: Number(c.codigo),
      descricao: String(c.descricao).trim(),
    }));

  const qsaRaw = Array.isArray(json.qsa) ? json.qsa : [];
  const qsa: SocioQsaRf[] = qsaRaw
    .filter((s: any) => String(s?.nome_socio ?? '').trim().length > 0)
    .map((s: any) => ({
      nome_socio: String(s.nome_socio).trim(),
      qualificacao_socio: String(s.qualificacao_socio ?? 'Sócio / Administrador').trim(),
      faixa_etaria: s.faixa_etaria ? String(s.faixa_etaria).trim() : null,
      data_entrada_sociedade: s.data_entrada_sociedade ? String(s.data_entrada_sociedade).trim() : null,
      identificador_de_socio: typeof s.identificador_de_socio === 'number' ? s.identificador_de_socio : undefined,
    }));

  return {
    cnpj,
    razaoSocial: String(json.razao_social ?? '').trim() || `CNPJ ${cnpj}`,
    nomeFantasia: json.nome_fantasia ? String(json.nome_fantasia).trim() || null : null,
    situacaoCadastral: sitDesc,
    ativa: sitDesc.includes('ATIV'),
    dataSituacaoCadastral: json.data_situacao_cadastral ? String(json.data_situacao_cadastral) : null,
    dataAbertura: json.data_inicio_atividade ? String(json.data_inicio_atividade) : null,
    porte: normalizarPorte(json.porte || json.descricao_porte),
    naturezaJuridica: json.natureza_juridica ? String(json.natureza_juridica).trim() : null,
    capitalSocial: Number(json.capital_social || 0),
    municipio: String(json.municipio ?? '').trim(),
    uf: String(json.uf ?? '').trim(),
    cnaePrincipal: cnaeCod > 0 || cnaeDesc ? { codigo: cnaeCod, descricao: cnaeDesc } : null,
    cnaesSecundarios,
    qsa,
    obtidoEmIso: new Date().toISOString(),
  };
}

export async function consultarReceitaFederalCnpj(
  cnpjBruto: string,
  opcoes?: { forcarAtualizacao?: boolean }
): Promise<DadosReceitaFederalCnpj> {
  const cnpj = limparCnpj14(cnpjBruto);
  if (!cnpj) {
    throw new ErroConsultaReceita(
      'Este recebedor não possui um CNPJ válido de 14 dígitos para consulta pública na Receita Federal.',
      'CNPJ_INVALIDO'
    );
  }

  const { valido, expirado } = lerCacheLocal(cnpj);
  if (valido && !opcoes?.forcarAtualizacao) {
    return {
      ...valido.dados,
      origemCache: true,
    };
  }

  const pendente = emAndamento.get(cnpj);
  if (pendente) return pendente;

  const requisicao = (async (): Promise<DadosReceitaFederalCnpj> => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_REQ_MS);

    try {
      const resp = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });

      if (resp.status === 429) {
        if (expirado) {
          return { ...expirado.dados, origemCache: true, cacheExpiradoFallback: true };
        }
        throw new ErroConsultaReceita(
          'Muitas consultas seguidas na base pública gratuita (limite temporário 429). Aguarde alguns segundos ou abra direto no site da Receita Federal abaixo.',
          'RATE_LIMIT',
          429
        );
      }

      if (resp.status === 404) {
        throw new ErroConsultaReceita(
          'CNPJ não localizado no espelho público da BrasilAPI. Você pode conferir o comprovante oficial diretamente no site da Receita Federal abaixo.',
          'NAO_ENCONTRADO',
          404
        );
      }

      if (!resp.ok) {
        if (expirado) {
          return { ...expirado.dados, origemCache: true, cacheExpiradoFallback: true };
        }
        throw new ErroConsultaReceita(
          `A base pública retornou status HTTP ${resp.status}. Tente novamente em instantes ou consulte direto na Receita Federal.`,
          'REDE',
          resp.status
        );
      }

      const json = await resp.json();
      const mapeado = mapearRespostaBrasilApi(cnpj, json);
      gravarCacheLocal(cnpj, mapeado);
      return { ...mapeado, origemCache: false };
    } catch (err) {
      if (err instanceof ErroConsultaReceita) throw err;
      if (expirado) {
        return { ...expirado.dados, origemCache: true, cacheExpiradoFallback: true };
      }
      throw new ErroConsultaReceita(
        'Não foi possível conectar à API pública de CNPJ neste momento. Verifique sua conexão ou abra o cartão CNPJ direto na Receita Federal.',
        'REDE'
      );
    } finally {
      window.clearTimeout(timer);
      emAndamento.delete(cnpj);
    }
  })();

  emAndamento.set(cnpj, requisicao);
  return requisicao;
}

export function formatarCodigoCnae(codigo: number): string {
  const s = String(codigo || '').padStart(7, '0');
  if (s.length !== 7) return String(codigo || '');
  return `${s.slice(0, 4)}-${s.slice(4, 5)}/${s.slice(5)}`;
}
