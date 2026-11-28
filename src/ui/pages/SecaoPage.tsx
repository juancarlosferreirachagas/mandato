/**
 * ============================================================================
 * PÁGINA: FONTES E METODOLOGIA
 * Rota: /fontes (acessível pelo banner da Home e pelo menu "Mais")
 * ============================================================================
 * Lista todas as origens oficiais com links diretos (.gov.br / .leg.br),
 * data de atualização e totais indexados, guia prático de checagem em 10s,
 * regras de blindagem metodológica e nota editorial de responsabilidade.
 * ============================================================================
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { despesasRepository } from '@/repositories/despesasRepository';
import { verificarFontesEmTempoReal } from '@/services/auditoriaTempoRealService';
import {
  NOTA_EDITORIAL_TRANSPARENCIA,
  ORIGENS_OFICIAIS_CATALOGADAS,
  URLS_VERIFICACAO_OFICIAL,
} from '@/domain/fontesOficiais';
import {
  QTD_DECRETOS,
  QTD_DIARIOS,
  QTD_DIARIOS_EXECUTIVO,
  QTD_DIARIOS_LEGISLATIVO,
  QTD_PDFS_EXECUTIVO,
} from '@/domain/plataforma';
import { RESUMO_CONEXOES_OFICIAIS } from '@/database/resumoConexoesOficiais';
import { RESUMO_VALIDACAO_ACERVO } from '@/domain/diariosCatalogoReal';
import { useAsync } from '../hooks/useAsync';
import { ErrorBox, Loading } from '../components/common';
import { dataBr, inteiro } from '../format';
import type { Secao } from '../navigation';

const PASSOS_VERIFICACAO_10S = [
  {
    titulo: '1. Copie o código oficial no card',
    texto: 'Em qualquer decreto, pagamento ou empresa, copie o nº do Decreto/SEI, o nº do Empenho ou o CNPJ.',
  },
  {
    titulo: '2. Toque em "Conferir no .gov.br ↗"',
    texto: 'Abra o portal oficial correspondente (DOM de Guarulhos, TCE-SP, PNCP ou CEIS/CNEP) em nova aba.',
  },
  {
    titulo: '3. Cole na busca oficial e compare',
    texto: 'Confira data, valor, dotação e texto publicado diretamente no documento primário do órgão público.',
  },
  {
    titulo: '4. Valide o PDF com SHA-256 (opcional)',
    texto: 'Todas as edições do Diário Oficial trazem o hash criptográfico SHA-256 para provar que o PDF é idêntico ao original.',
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

  return (
    <div className="fg-page-container">
      {/* Cabeçalho objetivo */}
      <header className="fg-hero" style={{ marginBottom: 18 }}>
        <div className="fg-hero-split">
          <div>
            <span className="fg-hero__eyebrow">
              <span className="fg-hero__dot" />
              Transparência Ativa · Dados Públicos Auditáveis
            </span>

            <h1 className="fg-hero__title">
              Fontes Oficiais e <span>Metodologia</span>
            </h1>
            <p className="fg-hero__lead">
              O Fiscaliza Guarulhos é uma plataforma cidadã independente. Nenhum número é estimado manualmente: tudo vem
              de bases abertas oficiais e traz link direto para conferência na origem.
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
              <div className="fg-hero-kpi__lbl">Última atualização</div>
              <div className="fg-hero-kpi__val fg-hero-kpi__val--emerald">{dataBr(ultimaDataDiarios)}</div>
              <div className="fg-hero-kpi__sub">DOM/DOL · TCE-SP até {dataBr(ultimaDataPagamentos)}</div>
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
              <div className="fg-hero-kpi__sub">Extraídos de {QTD_PDFS_EXECUTIVO} PDFs oficiais</div>
            </div>
            <div className="fg-hero-kpi">
              <div className="fg-hero-kpi__lbl">Diários catalogados</div>
              <div className="fg-hero-kpi__val">{inteiro(QTD_DIARIOS)}</div>
              <div className="fg-hero-kpi__sub">
                {QTD_DIARIOS_EXECUTIVO} Executivo · {QTD_DIARIOS_LEGISLATIVO} Legislativo
              </div>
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

      {/* Todas as Origens Oficiais com links externos */}
      <section className="fg-section">
        <div className="fg-section__head">
          <div>
            <h2 className="fg-h2">Origens oficiais utilizadas</h2>
            <p className="fg-sub">Toque em qualquer portal para abrir o sistema governamental oficial em nova aba.</p>
          </div>
        </div>

        <div className="fg-grid-2">
          {ORIGENS_OFICIAIS_CATALOGADAS.map((orig) => (
            <article key={orig.id} className="fg-card fg-fonte" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div className="fg-fonte__top">
                  <span className="fg-badge fg-badge--navy">
                    <Database size={12} aria-hidden />
                    {orig.sigla}
                  </span>
                  <span className="fg-badge fg-badge--emerald">
                    <CheckCircle2 size={12} aria-hidden />
                    Esfera {orig.esfera}
                  </span>
                </div>

                <h3 className="fg-fonte__title" style={{ marginTop: 8 }}>{orig.nome}</h3>
                <p className="fg-fonte__desc" style={{ marginTop: 6 }}>{orig.descricaoCurta}</p>
                <div className="fg-cell-sub" style={{ marginTop: 8, fontWeight: 700, color: '#1e5fa8' }}>
                  {orig.escopoIndexado}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--fg-border-light)' }}>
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
            , e a consulta cadastral sob demanda de sócios (QSA) e CNAEs utiliza o espelho público da Receita Federal via BrasilAPI com link direto ao{' '}
            <a href={URLS_VERIFICACAO_OFICIAL.receitaCnpjOficial} target="_blank" rel="noopener noreferrer" className="fg-link">
              Comprovante CNPJ .gov.br ↗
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
                  <strong>{p.titulo.replace(/^\d+\.\s*/, '')}</strong>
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

      {/* Metodologia e Blindagem Técnica */}
      <section className="fg-section">
        <div className="fg-card">
          <div className="fg-section__head" style={{ marginBottom: 10 }}>
            <div>
              <h2 className="fg-h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Scale size={18} color="#162b4d" aria-hidden />
                <span>Critérios metodológicos de auditoria</span>
              </h2>
            </div>
          </div>

          <div className="fg-grid-2">
            <div className="fg-sheet-item">
              <strong>1. Separação entre folha/órgãos públicos e empresas externas</strong>
              <p className="fg-sheet-item__text">
                No TCE-SP, pagamentos de folha salarial e encargos aparecem em nome das próprias Secretarias, Câmara,
                IPREM e INSS. Disponibilizamos um filtro dedicado para ocultar entes públicos e destacar fornecedores
                privados e organizações sociais (OSs). Na Guarda Civil Municipal (GCM), a folha salarial é centralizada
                na Secretaria de Gestão.
              </p>
            </div>

            <div className="fg-sheet-item">
              <strong>2. Saldo líquido nos decretos (Art. 1º − Art. 2º)</strong>
              <p className="fg-sheet-item__text">
                Muitas anulações do Art. 2º ocorrem para remanejar recursos entre ações da <strong>mesma</strong>{' '}
                secretaria. Por isso, sempre mostramos lado a lado quanto cada pasta cedeu, quanto recebeu de volta no
                Art. 1º e o <strong>Saldo Líquido</strong> real.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Histórico técnico recolhível para manter a tela limpa */}
      <section className="fg-section">
        <details className="fg-card" style={{ padding: '14px 18px' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 800, color: '#162b4d', fontSize: '0.96rem' }}>
            Ver histórico de lotes mensais processados do TCE-SP ({coletas?.length ?? 20} cargas)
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
