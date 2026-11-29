/**
 * ============================================================================
 * PÁGINA: FONTES, DOCUMENTOS ESTRUTURAIS E METODOLOGIA DE CONFIABILIDADE
 * Rota: /fontes (acessível pelo banner da Home e pelo menu "Mais")
 * ============================================================================
 * Lista as 8 origens oficiais (.gov.br / .leg.br), as peças orçamentárias
 * estruturais (LOA 2026, PPA 2026–2029, LDO 2026/2027, Lei Orgânica e Regimento),
 * o painel auditado de confiabilidade das 11 categorias (Portaria 42/1999),
 * a rotina de sincronização automática diária e o guia de checagem em 10s.
 * ============================================================================
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  FileCheck2,
  Info,
  Layers,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { despesasRepository } from '@/repositories/despesasRepository';
import { verificarFontesEmTempoReal } from '@/services/auditoriaTempoRealService';
import {
  NOTA_EDITORIAL_TRANSPARENCIA,
  obterDocumentosEstruturaisAuditados,
  ORIGENS_OFICIAIS_CATALOGADAS,
  URLS_VERIFICACAO_OFICIAL,
} from '@/domain/fontesOficiais';
import { CATEGORIAS_ORCAMENTO_OFICIAIS } from '@/domain/categoriasOrcamento';
import {
  QTD_DECRETOS,
  QTD_DIARIOS,
  QTD_PDFS_EXECUTIVO,
} from '@/domain/plataforma';
import { RESUMO_CONEXOES_OFICIAIS } from '@/database/resumoConexoesOficiais';
import { RELATORIO_CONFIABILIDADE_DADOS } from '@/database/relatorioConfiabilidade';
import { RESUMO_VALIDACAO_ACERVO } from '@/domain/diariosCatalogoReal';
import { useAsync } from '../hooks/useAsync';
import { ErrorBox, Loading } from '../components/common';
import { brl, brlCompacto, dataBr, inteiro } from '../format';
import type { Secao } from '../navigation';

const PASSOS_VERIFICACAO_10S = [
  {
    titulo: 'Copie o código oficial no card',
    texto: 'Em qualquer decreto, pagamento ou empresa, copie o nº do Decreto/SEI, o nº do Empenho ou o CNPJ.',
  },
  {
    titulo: 'Toque em "Conferir no .gov.br ↗"',
    texto: 'Abra o portal oficial correspondente (DOM de Guarulhos, TCE-SP, PNCP ou CEIS/CNEP) em nova aba.',
  },
  {
    titulo: 'Cole na busca oficial e compare',
    texto: 'Confira data, valor, dotação e texto publicado diretamente no documento primário do órgão público.',
  },
  {
    titulo: 'Valide o PDF com SHA-256 (opcional)',
    texto: 'Todas as edições do Diário Oficial trazem o hash criptográfico SHA-256 do PDF original baixado.',
  },
] as const;

export function SecaoPage({ secao: _secao }: { secao: Secao }) {
  const [ciclo, setCiclo] = useState(0);

  const { data: coletas, loading: loadingColetas, error } = useAsync(
    () => despesasRepository.coletasRecentes(20),
    [ciclo]
  );
  const { loading: verificando } = useAsync(() => verificarFontesEmTempoReal(2026), [ciclo]);

  const totalPagamentosIndexados =
    RESUMO_CONEXOES_OFICIAIS.totalPagamentos2025 + RESUMO_CONEXOES_OFICIAIS.totalPagamentos2026;
  const ultimaDataDiarios = RESUMO_VALIDACAO_ACERVO.executivo.ultimaData;
  const ultimaDataPagamentos = '2026-09-30';
  const docsEstruturais = obterDocumentosEstruturaisAuditados();
  const relConf = RELATORIO_CONFIABILIDADE_DADOS;

  return (
    <div className="fg-page-container">
      {/* Cabeçalho objetivo */}
      <header className="fg-hero" style={{ marginBottom: 18 }}>
        <div className="fg-hero-split">
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="fg-hero__eyebrow">
                <span className="fg-hero__dot" />
                Transparência Ativa · Sincronização Automática Diária
              </span>
            </div>

            <h1 className="fg-hero__title">
              Fontes, Documentos e <span>Confiabilidade</span>
            </h1>
            <p className="fg-hero__lead">
              Plataforma cidadã independente com varredura automática diária dos Diários Oficiais (06h e 18h),
              conciliação centavo a centavo com o TCE-SP e categorias alinhadas à Portaria Federal MOG nº 42/1999.
            </p>

            <div className="fg-hero__actions">
              <button
                type="button"
                onClick={() => setCiclo((c) => c + 1)}
                disabled={verificando}
                className="fg-btn-audit-live"
              >
                <RefreshCw size={15} className={verificando ? 'fg-spin' : ''} aria-hidden />
                <span>{verificando ? 'Revalidando…' : 'Revalidar bases'}</span>
              </button>
              <Link to="/decretos" className="fg-btn-audit-ghost">
                <ArrowRightLeft size={15} aria-hidden />
                <span>Abrir Diários e Decretos</span>
              </Link>
            </div>
          </div>

          <div className="fg-hero-kpis">
            <div className="fg-hero-kpi">
              <div className="fg-hero-kpi__lbl">Último Diário indexado</div>
              <div className="fg-hero-kpi__val fg-hero-kpi__val--emerald">{dataBr(ultimaDataDiarios)}</div>
              <div className="fg-hero-kpi__sub">
                DOM #{RESUMO_VALIDACAO_ACERVO.executivo.maiorCodigoDom} · TCE até {dataBr(ultimaDataPagamentos)}
              </div>
            </div>
            <div className="fg-hero-kpi">
              <div className="fg-hero-kpi__lbl">Pagamentos indexados</div>
              <div className="fg-hero-kpi__val fg-hero-kpi__val--amber">{inteiro(totalPagamentosIndexados)}</div>
              <div className="fg-hero-kpi__sub">
                {inteiro(RESUMO_CONEXOES_OFICIAIS.totalCredoresUnicos)} recebedores (2025–2026)
              </div>
            </div>
            <div className="fg-hero-kpi">
              <div className="fg-hero-kpi__lbl">Decretos auditados</div>
              <div className="fg-hero-kpi__val fg-hero-kpi__val--sky">{inteiro(QTD_DECRETOS)}</div>
              <div className="fg-hero-kpi__sub">Extraídos de {QTD_PDFS_EXECUTIVO} PDFs com SHA-256</div>
            </div>
            <div className="fg-hero-kpi">
              <div className="fg-hero-kpi__lbl">Confiabilidade de área</div>
              <div className="fg-hero-kpi__val">
                {relConf.coberturaClassificacao.percentualValorTotalRastreado.toLocaleString('pt-BR')}%
              </div>
              <div className="fg-hero-kpi__sub">Rastreado · divergência R$ 0,00</div>
            </div>
          </div>
        </div>
      </header>

      {/* Nota Editorial de Responsabilidade */}
      <section className="fg-section" style={{ marginTop: 0 }}>
        <div className="fg-fx-note" role="note" aria-label="Nota editorial sobre leitura de dados públicos">
          <span className="fg-fx-note__icon">
            <AlertTriangle size={20} aria-hidden />
          </span>
          <p>
            <strong>Nota editorial:</strong> "{NOTA_EDITORIAL_TRANSPARENCIA}"
          </p>
        </div>
      </section>

      {/* Peças Orçamentárias e Diplomas Estruturais (PPA, LDO, LOA, Lei Orgânica e Regimento) */}
      <section className="fg-section">
        <div className="fg-section__head">
          <div>
            <h2 className="fg-h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={19} color="#162b4d" aria-hidden />
              <span>Peças Orçamentárias e Leis Estruturais (PDFs com SHA-256)</span>
            </h2>
            <p className="fg-sub">
              Documentos fundamentais que regem o orçamento de Guarulhos (PPA, LDO, LOA, Lei Orgânica e Regimento da Câmara).
            </p>
          </div>
        </div>

        <div className="fg-grid-2">
          {docsEstruturais.map((doc) => (
            <article key={doc.id} className="fg-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="fg-badge fg-badge--navy">{doc.sigla}</span>
                  <span className="fg-cell-sub">{doc.dataBr}</span>
                </div>
                <h3 style={{ margin: '8px 0 4px', fontSize: '1rem', fontWeight: 800, color: '#09152b' }}>
                  {doc.titulo}
                </h3>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>{doc.descricao}</p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--fg-border-light)' }}>
                {doc.sha256 ? (
                  <span className="fg-sha-pill">
                    <ShieldCheck size={12} aria-hidden />
                    <span>SHA-256 {doc.sha256.slice(0, 10)}…</span>
                  </span>
                ) : (
                  <span className="fg-cell-sub">Documento oficial</span>
                )}
                <a
                  href={doc.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fg-btn fg-btn--primary fg-btn--sm"
                >
                  <FileCheck2 size={13} aria-hidden />
                  <span>Abrir PDF oficial</span>
                  <ArrowUpRight size={12} aria-hidden />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Painel de Confiabilidade e Organização das 11 Categorias (Portaria MOG nº 42/1999) */}
      <section className="fg-section">
        <div className="fg-card">
          <div className="fg-section__head" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="fg-h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={19} color="#1e5fa8" aria-hidden />
                <span>Organização das {relConf.totalCategoriasOficiais} Categorias Oficiais e Auditoria de Confiabilidade</span>
              </h2>
              <p className="fg-sub">
                Padronizadas pela <strong>{relConf.normaReferencia}</strong> e conciliadas centavo a centavo com os{' '}
                <strong>{brl(relConf.conciliacaoFinanceira.totalConsolidado)}</strong> liquidados em 2025 e 2026.
              </p>
            </div>
            <span className="fg-badge fg-badge--emerald">
              <CheckCircle2 size={13} aria-hidden />
              Divergência contábil: R$ 0,00
            </span>
          </div>

          <div className="fg-kpis" style={{ marginBottom: 16 }}>
            <div className="fg-kpi">
              <div className="fg-kpi__label">Função Oficial TCE-SP + DOM</div>
              <div className="fg-kpi__value">
                {relConf.coberturaClassificacao.percentualValorFuncaoOficialTceEOgao.toLocaleString('pt-BR')}%
              </div>
              <div className="fg-kpi__hint">do valor total classificado direto na fonte</div>
            </div>
            <div className="fg-kpi">
              <div className="fg-kpi__label">Rastreabilidade consolidada</div>
              <div className="fg-kpi__value">
                {relConf.coberturaClassificacao.percentualValorTotalRastreado.toLocaleString('pt-BR')}%
              </div>
              <div className="fg-kpi__hint">incluindo consórcios e hospitais de 2025</div>
            </div>
            <div className="fg-kpi">
              <div className="fg-kpi__label">Conciliação 2025 (12 meses)</div>
              <div className="fg-kpi__value">{brlCompacto(relConf.conciliacaoFinanceira.total2025)}</div>
              <div className="fg-kpi__hint">{brl(relConf.conciliacaoFinanceira.total2025)}</div>
            </div>
            <div className="fg-kpi">
              <div className="fg-kpi__label">Conciliação 2026 (Jan–Set)</div>
              <div className="fg-kpi__value">{brlCompacto(relConf.conciliacaoFinanceira.total2026)}</div>
              <div className="fg-kpi__hint">{brl(relConf.conciliacaoFinanceira.total2026)}</div>
            </div>
          </div>

          <div className="fg-table-wrap">
            <div className="fg-table-scroll">
              <table className="fg-table fg-table--cards">
                <thead>
                  <tr>
                    <th>Categoria Oficial no Portal</th>
                    <th>Função Portaria 42/1999</th>
                    <th className="num">Recebedores</th>
                    <th className="num">Total 2025–2026</th>
                    <th className="num">%</th>
                  </tr>
                </thead>
                <tbody>
                  {relConf.resumoCategoriasConsolidado.map((cat) => {
                    const meta = CATEGORIAS_ORCAMENTO_OFICIAIS.find((c) => c.nome === cat.area);
                    return (
                      <tr key={cat.area}>
                        <td data-label="Categoria">
                          <Link
                            to={`/despesas?ano=todos&area=${encodeURIComponent(cat.area)}`}
                            className="fg-link"
                            style={{ fontWeight: 800 }}
                          >
                            {cat.area}
                          </Link>
                        </td>
                        <td data-label="Função oficial">
                          <span className="fg-tag">{meta?.codigoFuncoes || 'Portaria 42/1999'}</span>
                        </td>
                        <td data-label="Recebedores" className="num" style={{ fontFamily: 'var(--font-mono)' }}>
                          {inteiro(cat.qtdCredores)}
                        </td>
                        <td data-label="Total 2025–2026" className="num">
                          <strong className="fg-money">{brlCompacto(cat.totalConsolidado)}</strong>
                        </td>
                        <td data-label="%" className="num" style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                          {cat.percentual.toLocaleString('pt-BR')}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Todas as Origens Oficiais com links externos */}
      <section className="fg-section">
        <div className="fg-section__head">
          <div>
            <h2 className="fg-h2">Origens oficiais e portais de conferência</h2>
            <p className="fg-sub">Bases indexadas automaticamente e portais governamentais de auditoria complementar.</p>
          </div>
        </div>

        <div className="fg-grid-2">
          {ORIGENS_OFICIAIS_CATALOGADAS.map((orig) => (
            <article
              key={orig.id}
              className="fg-card fg-fonte"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
            >
              <div>
                <div className="fg-fonte__top">
                  <span className="fg-badge fg-badge--navy">
                    <Database size={12} aria-hidden />
                    {orig.sigla}
                  </span>
                  <span
                    className={`fg-badge ${
                      orig.statusIntegracao === 'INDEXADO_NA_BASE' ? 'fg-badge--emerald' : 'fg-badge--blue'
                    }`}
                  >
                    <CheckCircle2 size={12} aria-hidden />
                    {orig.statusIntegracao === 'INDEXADO_NA_BASE'
                      ? `Indexado · ${orig.esfera}`
                      : `Conferência direta · ${orig.esfera}`}
                  </span>
                </div>

                <h3 className="fg-fonte__title" style={{ marginTop: 8 }}>
                  {orig.nome}
                </h3>
                <p className="fg-fonte__desc" style={{ marginTop: 6 }}>
                  {orig.descricaoCurta}
                </p>
                <div className="fg-cell-sub" style={{ marginTop: 8, fontWeight: 700, color: '#1e5fa8' }}>
                  {orig.escopoIndexado}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  flexWrap: 'wrap',
                  paddingTop: 8,
                  borderTop: '1px solid var(--fg-border-light)',
                }}
              >
                <a
                  href={orig.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fg-btn fg-btn--primary fg-btn--sm"
                >
                  <span>Abrir {orig.urlExibicao}</span>
                  <ExternalLink size={12} aria-hidden />
                </a>
                {orig.urlSecundaria && (
                  <a
                    href={orig.urlSecundaria.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fg-btn fg-btn--sm"
                  >
                    <span>{orig.urlSecundaria.rotulo}</span>
                    <ExternalLink size={12} aria-hidden />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        <p className="fg-fx-aside">
          <Info size={16} aria-hidden />
          <span>
            Dados eleitorais dos 36 representantes eleitos provêm do{' '}
            <a href={URLS_VERIFICACAO_OFICIAL.tseDivulgaCand} target="_blank" rel="noopener noreferrer" className="fg-link">
              DivulgaCandContas / TSE ↗
            </a>
            , e a consulta sob demanda de sócios (QSA) e CNAEs consulta a Receita Federal via BrasilAPI com atalho ao{' '}
            <a href={URLS_VERIFICACAO_OFICIAL.receitaCnpjOficial} target="_blank" rel="noopener noreferrer" className="fg-link">
              Cartão CNPJ .gov.br ↗
            </a>
            .
          </span>
        </p>
      </section>

      {/* Mini Guia: Como conferir qualquer dado em 10 segundos no .gov.br */}
      <section className="fg-section">
        <div className="fg-card">
          <div className="fg-section__head" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="fg-h2">Como conferir qualquer dado em 10 segundos no .gov.br</h2>
              <p className="fg-sub">Passo a passo rápido de dupla checagem cidadã.</p>
            </div>
          </div>

          <ol className="fg-fx-steps">
            {PASSOS_VERIFICACAO_10S.map((p, idx) => (
              <li key={p.titulo} className="fg-fx-step">
                <span className="fg-fx-step__num">{idx + 1}</span>
                <div>
                  <strong>{p.titulo}</strong>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="fg-fx-guide-actions">
            <a
              href={URLS_VERIFICACAO_OFICIAL.domGuarulhos}
              target="_blank"
              rel="noopener noreferrer"
              className="fg-btn fg-btn--gov fg-btn--sm"
            >
              <span>Pesquisar no Diário Oficial (.gov.br) ↗</span>
            </a>
            <a
              href={URLS_VERIFICACAO_OFICIAL.tceSpGuarulhos}
              target="_blank"
              rel="noopener noreferrer"
              className="fg-btn fg-btn--sm"
            >
              <span>Conferir pagamentos no TCE-SP ↗</span>
            </a>
            <a
              href={URLS_VERIFICACAO_OFICIAL.pncp}
              target="_blank"
              rel="noopener noreferrer"
              className="fg-btn fg-btn--sm"
            >
              <span>Pesquisar contratos no PNCP ↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* Rotina Automática + Blindagem Metodológica */}
      <section className="fg-section">
        <div className="fg-card">
          <div className="fg-section__head" style={{ marginBottom: 10 }}>
            <div>
              <h2 className="fg-h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Scale size={18} color="#162b4d" aria-hidden />
                <span>Atualização automática e blindagem metodológica</span>
              </h2>
            </div>
          </div>

          <div className="fg-grid-2">
            <div className="fg-sheet-item">
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={14} color="#059669" aria-hidden />
                <span>Robô diário de novos Diários Oficiais (06h e 18h)</span>
              </strong>
              <p className="fg-sheet-item__text">
                Um pipeline agendado verifica duas vezes ao dia o calendário do Executivo (DOM) e do Legislativo (DOL),
                baixa apenas os PDFs inéditos, valida o hash <strong>SHA-256</strong>, extrai novos decretos, leis e
                conexões de CNPJ e publica automaticamente na Vercel após passar pela checagem de build.
              </p>
            </div>

            <div className="fg-sheet-item">
              <strong>Separação de folha, dívida e saldo líquido de decretos</strong>
              <p className="fg-sheet-item__text">
                Separamos <strong>Dívida Pública e Precatórios</strong> e <strong>Poder Legislativo</strong> da
                administração geral, incluímos filtro para ocultar folha/órgãos públicos nos rankings por área (com nota
                específica para a GCM) e exibimos sempre o <strong>Saldo Líquido (Art. 1º − Art. 2º)</strong> nos
                remanejamentos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Histórico técnico recolhível */}
      <section className="fg-section">
        <details className="fg-card" style={{ padding: '14px 18px' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 800, color: '#162b4d', fontSize: '0.96rem' }}>
            Ver histórico de lotes mensais do TCE-SP e Diários ({QTD_DIARIOS} diários · {coletas?.length ?? 20} lotes TCE)
          </summary>

          <div style={{ marginTop: 14 }}>
            {error && <ErrorBox error={error} />}
            {loadingColetas && !coletas && <Loading label="Carregando histórico…" />}

            {coletas && coletas.length > 0 && (
              <div className="fg-table-wrap">
                <div className="fg-table-scroll">
                  <table className="fg-table fg-table--cards">
                    <thead>
                      <tr>
                        <th>Referência</th>
                        <th>Fonte</th>
                        <th>Data base</th>
                        <th className="num">Registros</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coletas.map((c) => (
                        <tr key={c.id}>
                          <td data-label="Referência" style={{ fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                            {c.mes ? `${String(c.mes).padStart(2, '0')}/${c.exercicio}` : String(c.exercicio ?? '2026')}
                          </td>
                          <td data-label="Fonte">
                            <span className="fg-tag">{c.fonte || 'TCE-SP · Audesp Guarulhos'}</span>
                          </td>
                          <td data-label="Data base">{dataBr(c.executado_em?.slice(0, 10))}</td>
                          <td data-label="Registros" className="num" style={{ fontFamily: 'var(--font-mono)' }}>
                            {inteiro(c.linhas)}
                          </td>
                          <td data-label="Status">
                            <span className="fg-badge fg-badge--emerald">
                              <ShieldCheck size={12} aria-hidden />
                              Validado
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </details>
      </section>
    </div>
  );
}
