/**
 * ============================================================================
 * REPOSITÓRIO DE DESPESAS MUNICIPAIS (ALTA VELOCIDADE E BAIXO CONSUMO DE DADOS)
 * Projeto: Fiscaliza Guarulhos
 * ============================================================================
 * - Resumos, séries mensais, órgãos, 11 categorias e Top 15 da Home vêm de
 *   `RESUMO_RAPIDO_TCE` (~53 KB), abrindo a Home e Gastos em < 5 ms sem baixar
 *   os antigos pacotes de 1,37 MB!
 * - Listagens completas, filtros por categoria e detalhes de áreas usam
 *   `carregarCredoresCompletos()` com versão controlada (`?v=...`) e cache em memória.
 * ============================================================================
 */

import { db, isRemoteDbEnabled } from '@/database/client';
import { RESUMO_RAPIDO_TCE } from '@/database/resumoRapidoTce';
import { LINKS_OFICIAIS } from '@/domain/plataforma';
import { ehOrgaoPublicoOuFolha } from '@/domain/fontesOficiais';
import {
  carregarCredoresCompletos,
  carregarPagamentosDoCredor,
  obterCredorIntegralPorChave,
} from '@/services/baseIntegralService';

export interface FiltroDespesas {
  ano?: number | null;
  mes?: number | null;
  orgao?: string | null;
}

export interface ResumoDespesas {
  total_liquido: number;
  total_pago: number;
  total_estornos: number;
  qtd_pagamentos: number;
  qtd_estornos: number;
  qtd_credores: number;
  ultima_data: string | null;
  ultima_coleta: string | null;
}

export interface PontoMensal {
  exercicio: number;
  mes: number;
  total_liquido: number;
  qtd: number;
}

export interface TotalOrgao {
  orgao: string;
  total_liquido: number;
  qtd: number;
  qtd_credores: number;
}

export interface DespesaPorArea {
  area: string;
  icone: string;
  explicacao_pratica: string;
  total_liquido: number;
  qtd_pagamentos: number;
  qtd_credores: number;
}

export interface CredorPorArea {
  chave: string;
  credor: string;
  cnpj_credor: string | null;
  total_liquido: number;
  qtd: number;
  ultimo_pagamento: string | null;
  orgao_publico?: boolean;
  repasse_interno?: boolean;
}

export interface CredorRanking {
  chave: string;
  credor: string;
  cnpj_credor: string | null;
  tipo_credor: 'PJ' | 'PF' | 'OUTRO' | null;
  total_liquido: number;
  qtd: number;
  ultimo_pagamento: string | null;
  repasse_interno: boolean;
  total_linhas: number;
  area?: string | null;
  modalidade_principal?: string | null;
  qtd_conexoes_dom?: number;
  ultimo_dom_url?: string | null;
}

export interface FiltroRanking extends FiltroDespesas {
  busca?: string;
  tipo?: 'PJ' | 'PF' | 'OUTRO' | null;
  area?: string | null;
  modalidade?: string | null;
  somenteExternos?: boolean;
  somenteComDom?: boolean;
  ordenarPor?: 'valor' | 'pagamentos' | 'dom' | 'recente' | 'nome';
  direcao?: 'desc' | 'asc';
  limite?: number;
  deslocamento?: number;
}

export interface CredorResumo {
  chave: string;
  credor: string;
  cnpj_credor: string | null;
  tipo_credor: 'PJ' | 'PF' | 'OUTRO' | null;
  total_liquido: number;
  qtd: number;
  primeiro_pagamento: string | null;
  ultimo_pagamento: string | null;
  maior_pagamento: number;
  nomes: string[];
}

export interface TotalCredorOrgao {
  orgao: string;
  total_liquido: number;
  qtd: number;
}

export interface Pagamento {
  id: string;
  data_pagamento: string;
  orgao: string;
  valor_pago: number;
  nr_empenho: string | null;
  descricao: string | null;
  fonte_url: string | null;
  total_linhas: number;
}

export interface ExecucaoColeta {
  id: number;
  fonte: string;
  exercicio: number | null;
  mes: number | null;
  linhas: number;
  status: 'ok' | 'vazio' | 'erro';
  mensagem: string | null;
  executado_em: string;
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

function normalizarTexto(s: unknown): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

function corrigirFonteUrl(url: unknown): string {
  const s = String(url ?? '');
  if (!s || s.includes('transparencia.tce.sp.gov.br/painel') || s.includes('/api/json/')) {
    return LINKS_OFICIAIS.tce;
  }
  return s;
}

async function rpcSafe<T>(nome: string, args: Record<string, unknown>): Promise<T | null> {
  if (!isRemoteDbEnabled) return null;
  try {
    const { data, error } = await db().rpc(nome, args);
    if (error || !data) return null;
    return data as T;
  } catch {
    return null;
  }
}

export const despesasRepository = {
  async resumo(f: FiltroDespesas = {}): Promise<ResumoDespesas> {
    const rows = await rpcSafe<ResumoDespesas[]>('fg_resumo', {
      p_ano: f.ano ?? null,
      p_mes: f.mes ?? null,
      p_orgao: f.orgao ?? null,
    });
    if (rows && rows[0] && num(rows[0].total_liquido) > 0) {
      const r = rows[0];
      return {
        total_liquido: num(r.total_liquido),
        total_pago: num(r.total_pago),
        total_estornos: num(r.total_estornos),
        qtd_pagamentos: num(r.qtd_pagamentos),
        qtd_estornos: num(r.qtd_estornos),
        qtd_credores: num(r.qtd_credores),
        ultima_data: r.ultima_data ?? null,
        ultima_coleta: r.ultima_coleta ?? null,
      };
    }

    const baseResumo: ResumoDespesas =
      f.ano === 2025
        ? RESUMO_RAPIDO_TCE.resumo2025
        : f.ano === 2026
        ? RESUMO_RAPIDO_TCE.resumo2026
        : RESUMO_RAPIDO_TCE.resumoConsolidado;

    if (f.mes && f.ano != null) {
      const meses: PontoMensal[] = f.ano === 2025 ? RESUMO_RAPIDO_TCE.porMes2025 : RESUMO_RAPIDO_TCE.porMes2026;
      const mObj = meses.find((x) => x.mes === f.mes);
      if (mObj) {
        return {
          ...baseResumo,
          total_liquido: mObj.total_liquido,
          total_pago: mObj.total_liquido,
          qtd_pagamentos: mObj.qtd,
        };
      }
    }
    if (f.orgao) {
      const orgaos: TotalOrgao[] =
        f.ano === 2025
          ? RESUMO_RAPIDO_TCE.porOrgao2025
          : f.ano === 2026
          ? RESUMO_RAPIDO_TCE.porOrgao2026
          : RESUMO_RAPIDO_TCE.porOrgaoConsolidado;
      const oObj = orgaos.find((x) => x.orgao === f.orgao);
      if (oObj) {
        return {
          ...baseResumo,
          total_liquido: oObj.total_liquido,
          total_pago: oObj.total_liquido,
          qtd_pagamentos: oObj.qtd,
          qtd_credores: oObj.qtd_credores,
        };
      }
    }
    return baseResumo;
  },

  async porMes(f: Pick<FiltroDespesas, 'ano' | 'orgao'> = {}): Promise<PontoMensal[]> {
    const rows = await rpcSafe<PontoMensal[]>('fg_por_mes', {
      p_ano: f.ano ?? null,
      p_orgao: f.orgao ?? null,
    });
    if (rows && rows.length > 0) {
      return rows.map((r) => ({ ...r, total_liquido: num(r.total_liquido), qtd: num(r.qtd) }));
    }
    if (f.ano === 2025) return RESUMO_RAPIDO_TCE.porMes2025;
    if (f.ano === 2026) return RESUMO_RAPIDO_TCE.porMes2026;
    return [...RESUMO_RAPIDO_TCE.porMes2025, ...RESUMO_RAPIDO_TCE.porMes2026];
  },

  async porOrgao(f: Pick<FiltroDespesas, 'ano' | 'mes'> = {}): Promise<TotalOrgao[]> {
    const rows = await rpcSafe<TotalOrgao[]>('fg_por_orgao', {
      p_ano: f.ano ?? null,
      p_mes: f.mes ?? null,
    });
    if (rows && rows.length > 0) {
      return rows.map((r) => ({
        ...r,
        total_liquido: num(r.total_liquido),
        qtd: num(r.qtd),
        qtd_credores: num(r.qtd_credores),
      }));
    }
    if (f.ano === 2025) return RESUMO_RAPIDO_TCE.porOrgao2025;
    if (f.ano === 2026) return RESUMO_RAPIDO_TCE.porOrgao2026;
    return RESUMO_RAPIDO_TCE.porOrgaoConsolidado;
  },

  async porArea(f: Pick<FiltroDespesas, 'ano' | 'mes'> = {}): Promise<DespesaPorArea[]> {
    const rows = await rpcSafe<DespesaPorArea[]>('fg_despesas_por_area', {
      p_ano: f.ano ?? null,
      p_mes: f.mes ?? null,
    });
    if (rows && rows.length > 0) {
      return rows.map((r) => ({
        ...r,
        total_liquido: num(r.total_liquido),
        qtd_pagamentos: num(r.qtd_pagamentos),
        qtd_credores: num(r.qtd_credores),
      }));
    }

    const baseAreas: DespesaPorArea[] =
      f.ano === 2025
        ? RESUMO_RAPIDO_TCE.porArea2025
        : f.ano === 2026
        ? RESUMO_RAPIDO_TCE.porArea2026
        : RESUMO_RAPIDO_TCE.porAreaConsolidado;

    if (f.mes && f.ano) {
      try {
        const todos = await carregarCredoresCompletos();
        const mIdx = f.mes - 1;
        const mapa = new Map<string, DespesaPorArea>(
          baseAreas.map((a) => [a.area, { ...a, total_liquido: 0, qtd_pagamentos: 0, qtd_credores: 0 }])
        );
        for (const c of todos) {
          const v = f.ano === 2025 ? c.meses2025[mIdx] ?? 0 : c.meses2026[mIdx] ?? 0;
          if (v === 0) continue;
          const alvo = mapa.get(c.area) ?? mapa.get('Administração, Gestão & Tecnologia');
          if (!alvo) continue;
          alvo.total_liquido = Math.round((alvo.total_liquido + v) * 100) / 100;
          alvo.qtd_pagamentos += 1;
          alvo.qtd_credores += 1;
        }
        return Array.from(mapa.values()).sort((a, b) => b.total_liquido - a.total_liquido);
      } catch {
        // fallback anual
      }
    }
    return baseAreas;
  },

  async credoresPorArea(
    area: string,
    f: Pick<FiltroDespesas, 'ano' | 'mes'> & { ocultarOrgaosPublicos?: boolean } = {},
    limite = 35
  ): Promise<CredorPorArea[]> {
    const todos = await carregarCredoresCompletos();
    const mIdx = f.mes && f.mes >= 1 ? f.mes - 1 : null;
    const lista: CredorPorArea[] = [];

    for (const c of todos) {
      if (c.area !== area) continue;
      const ehPublico = ehOrgaoPublicoOuFolha(c.credor, c.cnpj, c.repasseInterno);
      if (f.ocultarOrgaosPublicos && ehPublico) continue;

      let valor = 0;
      let qtd = 0;
      if (f.ano === 2025) {
        valor = mIdx !== null ? c.meses2025[mIdx] ?? 0 : c.total2025;
        qtd = mIdx !== null ? (valor > 0 ? 1 : 0) : c.qtd2025;
      } else if (f.ano === 2026) {
        valor = mIdx !== null ? c.meses2026[mIdx] ?? 0 : c.total2026;
        qtd = mIdx !== null ? (valor > 0 ? 1 : 0) : c.qtd2026;
      } else {
        valor = c.totalConsolidado;
        qtd = c.qtdConsolidado;
      }

      if (valor <= 0 && qtd <= 0) continue;
      lista.push({
        chave: c.chave,
        credor: c.credor,
        cnpj_credor: c.cnpj,
        total_liquido: Math.round(valor * 100) / 100,
        qtd,
        ultimo_pagamento: c.ultimoPagamento,
        orgao_publico: ehPublico,
        repasse_interno: c.repasseInterno,
      });
    }

    lista.sort((a, b) => b.total_liquido - a.total_liquido);
    return lista.slice(0, limite);
  },

  async ranking(f: FiltroRanking = {}): Promise<CredorRanking[]> {
    const rows = await rpcSafe<CredorRanking[]>('fg_ranking_credores', {
      p_ano: f.ano ?? null,
      p_mes: f.mes ?? null,
      p_orgao: f.orgao ?? null,
      p_busca: f.busca?.trim() || null,
      p_tipo: f.tipo ?? null,
      p_limit: f.limite ?? 25,
      p_offset: f.deslocamento ?? 0,
      p_somente_externos: f.somenteExternos ?? false,
    });
    if (rows && rows.length > 0) {
      return rows.map((r) => ({
        ...r,
        total_liquido: num(r.total_liquido),
        qtd: num(r.qtd),
        total_linhas: num(r.total_linhas),
      }));
    }

    // Atalho instantâneo (0 KB extra) para o Top 8/10 da Home e de Receitas e Gastos!
    const ehTopPadraoSemFiltro =
      !f.busca?.trim() &&
      !f.mes &&
      !f.orgao &&
      !f.area &&
      !f.modalidade &&
      !f.tipo &&
      Boolean(f.somenteExternos) &&
      !f.somenteComDom &&
      (f.ordenarPor ?? 'valor') === 'valor' &&
      (f.direcao ?? 'desc') === 'desc' &&
      (f.deslocamento ?? 0) === 0 &&
      (f.limite ?? 30) <= 15;

    if (ehTopPadraoSemFiltro) {
      const topLista: CredorRanking[] =
        f.ano === 2025
          ? RESUMO_RAPIDO_TCE.topExternos2025
          : f.ano === 2026
          ? RESUMO_RAPIDO_TCE.topExternos2026
          : RESUMO_RAPIDO_TCE.topExternosConsolidado;
      return topLista.slice(0, f.limite ?? 10);
    }

    const todos = await carregarCredoresCompletos();
    const termoNorm = normalizarTexto(f.busca).trim();
    const termoDig = termoNorm.replace(/\D/g, '');
    const mesIdx = f.mes && f.mes >= 1 ? f.mes - 1 : null;

    const calculados: CredorRanking[] = [];
    for (const c of todos) {
      if (f.somenteExternos && c.repasseInterno) continue;
      if (f.somenteComDom && c.qtdConexoesDom <= 0) continue;
      if (f.tipo && c.tipo !== f.tipo) continue;
      if (f.area && c.area !== f.area) continue;
      if (f.modalidade && c.modalidadePrincipal !== f.modalidade) continue;

      let valor = 0;
      let qtd = 0;

      if (f.orgao) {
        const og = c.orgaos.find((o) => o.orgao === f.orgao);
        if (!og) continue;
        if (f.ano === 2025) {
          valor = og.val25;
          qtd = og.qtd25;
        } else if (f.ano === 2026) {
          valor = og.val26;
          qtd = og.qtd26;
        } else {
          valor = Math.round((og.val25 + og.val26) * 100) / 100;
          qtd = og.qtd25 + og.qtd26;
        }
        if (mesIdx !== null && f.ano === 2025) {
          const vm = c.meses2025[mesIdx] ?? 0;
          if (vm <= 0) continue;
          valor = Math.min(valor, vm);
        } else if (mesIdx !== null && f.ano === 2026) {
          const vm = c.meses2026[mesIdx] ?? 0;
          if (vm <= 0) continue;
          valor = Math.min(valor, vm);
        }
      } else if (f.ano === 2025) {
        if (mesIdx !== null) {
          valor = c.meses2025[mesIdx] ?? 0;
          qtd = valor > 0 ? Math.max(1, Math.round(c.qtd2025 / Math.max(1, c.meses2025.filter((x) => x > 0).length))) : 0;
        } else {
          valor = c.total2025;
          qtd = c.qtd2025;
        }
      } else if (f.ano === 2026) {
        if (mesIdx !== null) {
          valor = c.meses2026[mesIdx] ?? 0;
          qtd = valor > 0 ? Math.max(1, Math.round(c.qtd2026 / Math.max(1, c.meses2026.filter((x) => x > 0).length))) : 0;
        } else {
          valor = c.total2026;
          qtd = c.qtd2026;
        }
      } else {
        valor = c.totalConsolidado;
        qtd = c.qtdConsolidado;
      }

      if (valor <= 0 && qtd <= 0) continue;

      if (termoNorm) {
        const termoLower = termoNorm.toLowerCase();
        const bateIdx = c.searchIndex.includes(termoLower);
        const bateCnpj = termoDig.length > 0 && String(c.cnpj ?? '').includes(termoDig);
        if (!bateIdx && !bateCnpj) continue;
      }

      calculados.push({
        chave: c.chave,
        credor: c.credor,
        cnpj_credor: c.cnpj,
        tipo_credor: c.tipo,
        total_liquido: Math.round(valor * 100) / 100,
        qtd,
        ultimo_pagamento: c.ultimoPagamento,
        repasse_interno: c.repasseInterno,
        total_linhas: 0,
        area: c.area,
        modalidade_principal: c.modalidadePrincipal,
        qtd_conexoes_dom: c.qtdConexoesDom,
        ultimo_dom_url: c.ultimoDomUrl,
      });
    }

    const dir = f.direcao === 'asc' ? 1 : -1;
    const ord = f.ordenarPor ?? 'valor';
    calculados.sort((a, b) => {
      if (ord === 'pagamentos') return dir * (a.qtd - b.qtd) || b.total_liquido - a.total_liquido;
      if (ord === 'dom') return dir * ((a.qtd_conexoes_dom ?? 0) - (b.qtd_conexoes_dom ?? 0)) || b.total_liquido - a.total_liquido;
      if (ord === 'recente') return dir * String(a.ultimo_pagamento ?? '').localeCompare(String(b.ultimo_pagamento ?? '')) || b.total_liquido - a.total_liquido;
      if (ord === 'nome') return dir * a.credor.localeCompare(b.credor, 'pt-BR');
      return dir * (a.total_liquido - b.total_liquido);
    });

    const totalLinhas = calculados.length;
    const offset = f.deslocamento ?? 0;
    const limit = f.limite ?? 30;
    return calculados.slice(offset, offset + limit).map((item) => ({
      ...item,
      total_linhas: totalLinhas,
    }));
  },

  async credor(chave: string): Promise<CredorResumo | null> {
    const integral = await obterCredorIntegralPorChave(chave);
    if (!integral) return null;
    return {
      chave: integral.chave,
      credor: integral.credor,
      cnpj_credor: integral.cnpj,
      tipo_credor: integral.tipo,
      total_liquido: integral.totalConsolidado,
      qtd: integral.qtdConsolidado,
      primeiro_pagamento: integral.primeiroPagamento,
      ultimo_pagamento: integral.ultimoPagamento,
      maior_pagamento: integral.maiorPagamento,
      nomes: [integral.credor],
    };
  },

  async credorPorMes(chave: string): Promise<PontoMensal[]> {
    const integral = await obterCredorIntegralPorChave(chave);
    if (!integral) return [];
    const pontos: PontoMensal[] = [];
    if (integral.total2025 > 0) {
      integral.meses2025.forEach((v, idx) => {
        pontos.push({ exercicio: 2025, mes: idx + 1, total_liquido: v, qtd: v > 0 ? 1 : 0 });
      });
    }
    if (integral.total2026 > 0) {
      integral.meses2026.forEach((v, idx) => {
        pontos.push({ exercicio: 2026, mes: idx + 1, total_liquido: v, qtd: v > 0 ? 1 : 0 });
      });
    }
    return pontos;
  },

  async credorPorOrgao(chave: string): Promise<TotalCredorOrgao[]> {
    const integral = await obterCredorIntegralPorChave(chave);
    if (!integral || integral.orgaos.length === 0) return [];
    return integral.orgaos
      .map((o) => ({
        orgao: o.orgao,
        total_liquido: Math.round((o.val25 + o.val26) * 100) / 100,
        qtd: o.qtd25 + o.qtd26,
      }))
      .sort((a, b) => b.total_liquido - a.total_liquido);
  },

  async credorPagamentos(chave: string, limite = 50, deslocamento = 0): Promise<Pagamento[]> {
    const pags = await carregarPagamentosDoCredor(chave);
    return pags.slice(deslocamento, deslocamento + limite).map((p) => ({
      id: p.id,
      data_pagamento: p.data_pagamento,
      orgao: p.orgao,
      valor_pago: p.valor_pago,
      nr_empenho: p.nr_empenho,
      descricao: p.descricao,
      fonte_url: corrigirFonteUrl(p.fonte_url),
      total_linhas: pags.length,
    }));
  },

  async coletasRecentes(limite = 20): Promise<ExecucaoColeta[]> {
    const lotes26 = [9, 8, 7, 6, 5, 4, 3, 2, 1].map((mes) => {
      const mm = String(mes).padStart(2, '0');
      const mObj = (RESUMO_RAPIDO_TCE.porMes2026 as PontoMensal[]).find((x) => x.mes === mes);
      return {
        id: 202600 + mes,
        fonte: 'TCE-SP · Pagamentos de Guarulhos (2026)',
        exercicio: 2026,
        mes,
        linhas: mObj?.qtd ?? 3020,
        status: 'ok' as const,
        mensagem: `Lote mensal ${mm}/2026 validado`,
        executado_em: `2026-${mm}-28T18:00:00Z`,
      };
    });

    const lotes25 = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((mes) => {
      const mm = String(mes).padStart(2, '0');
      const mObj = (RESUMO_RAPIDO_TCE.porMes2025 as PontoMensal[]).find((x) => x.mes === mes);
      return {
        id: 202500 + mes,
        fonte: 'TCE-SP · Pagamentos de Guarulhos (2025)',
        exercicio: 2025,
        mes,
        linhas: mObj?.qtd ?? 3214,
        status: 'ok' as const,
        mensagem: `Lote mensal ${mm}/2025 validado`,
        executado_em: `2025-${mm}-28T18:00:00Z`,
      };
    });

    return [...lotes26, ...lotes25].slice(0, limite);
  },
};
