/**
 * ============================================================================
 * PAINEL DE INDICADORES DE AUDITORIA PROFISSIONAL (PADRÃO TCE-SP / LRF)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Apresenta 4 métricas objetivas de controle externo em design limpo, com
 * gaveta explicativa (Raio-X) incluindo o Saldo Líquido (Art. 1º − Art. 2º)
 * de remanejamentos por secretaria para distinguir remanejamento interno
 * na própria pasta de redução real entre secretarias.
 * ============================================================================
 */

import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  FileCheck2,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { RESUMO_CONEXOES_OFICIAIS } from '@/database/resumoConexoesOficiais';
import { QTD_DECRETOS, QTD_PDFS_EXECUTIVO } from '@/domain/plataforma';
import { useNavegarDePainel } from '../hooks/useVoltarInteligente';
import { PainelRaioX } from './PainelRaioX';
import { brl, brlCompacto, inteiro } from '../format';

type IndicadorId = 'curva_abc' | 'dispensas' | 'decretos' | 'lastro' | null;

export interface BalancoSecretariaItem {
  orgao: string;
  recebido: number;
  anulado: number;
  saldoLiquido: number;
  remanejadoNaPropriaPasta: number;
  cedidoParaOutrasPastas: number;
  recebidoDeOutrasPastas: number;
  recursoNovo: number;
  qtdRecebeu: number;
  qtdCedeu: number;
}

export function ListaSaldoLiquidoCedentes({
  balanco,
  limite = 8,
}: {
  balanco: BalancoSecretariaItem[];
  limite?: number;
}) {
  const maisAnuladas = [...balanco]
    .filter((b) => b.anulado > 0)
    .sort((a, b) => b.anulado - a.anulado)
    .slice(0, limite);

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {maisAnuladas.map((b) => {
        const somaMov = Math.max(1, b.recebido + b.anulado);
        const pctIn = Math.round((b.recebido / somaMov) * 100);
        const pctOut = 100 - pctIn;
        const saldoPos = b.saldoLiquido >= 0;
        const quaseInterno = Math.abs(b.saldoLiquido) < b.anulado * 0.05;

        return (
          <div key={b.orgao} className="fg-sheet-item">
            <div className="fg-sheet-item__top">
              <strong>{b.orgao}</strong>
              <span className={`fg-badge ${quaseInterno ? 'fg-badge--blue' : saldoPos ? 'fg-badge--emerald' : 'fg-badge--red'}`}>
                {quaseInterno
                  ? 'Remanejamento interno'
                  : saldoPos
                  ? 'Ganho líquido na pasta'
                  : 'Cedeu p/ outras pastas'}
              </span>
            </div>

            <dl className="fg-bal__nums">
              <div>
                <dt>Anulado/cedido (Art. 2º)</dt>
                <dd style={{ color: '#b91c1c' }}>− {brlCompacto(b.anulado)}</dd>
              </div>
              <div>
                <dt>Recebido de volta (Art. 1º)</dt>
                <dd style={{ color: '#1e5fa8' }}>+ {brlCompacto(b.recebido)}</dd>
              </div>
              <div>
                <dt>Saldo Líquido</dt>
                <dd className={`fg-bal__saldo ${saldoPos ? 'is-pos' : 'is-neg'}`}>
                  {saldoPos ? '+ ' : '− '}
                  {brlCompacto(Math.abs(b.saldoLiquido))}
                </dd>
              </div>
            </dl>

            <div className="fg-bal__bar" aria-hidden>
              <div className="fg-bal__bar-in" style={{ width: `${pctIn}%` }} />
              <div className="fg-bal__bar-out" style={{ width: `${pctOut}%` }} />
            </div>

            <div className="fg-bal__legend">
              <span>
                <i className="fg-bal__dot fg-bal__dot--in" />
                Na própria pasta: <strong>{brlCompacto(b.remanejadoNaPropriaPasta)}</strong>
              </span>
              {b.cedidoParaOutrasPastas > 0 && (
                <span>
                  <i className="fg-bal__dot fg-bal__dot--out" />
                  Corte p/ outras secretarias: <strong>{brlCompacto(b.cedidoParaOutrasPastas)}</strong>
                </span>
              )}
            </div>
          </div>
        );
      })}
      <p className="fg-bal__nota">
        Saldo Líquido = Recebido no Art. 1º menos Anulado no Art. 2º. Quando uma secretaria anula dotação de uma ação
        para reforçar outra ação dela mesma, o dinheiro permanece na própria área (remanejamento interno).
      </p>
    </div>
  );
}

export function PainelIndicadoresAuditoria() {
  const [selecionado, setSelecionado] = useState<IndicadorId>(null);
  const navegarDePainel = useNavegarDePainel();
  const ind = (RESUMO_CONEXOES_OFICIAIS as any).indicadoresAuditoria as
    | {
        totalPagoExternosConsolidado: number;
        top10Valor: number;
        top10Percentual: number;
        top50Valor: number;
        top50Percentual: number;
        contratacoesDiretas2026Valor: number;
        contratacoesDiretas2026Empresas: number;
        totalMovimentadoDecretos: number;
        topSecretariasSuplementadas: { orgao: string; valor: number; qtd: number }[];
        topSecretariasCedentes: { orgao: string; valor: number; qtd: number }[];
        balancoSecretarias?: BalancoSecretariaItem[];
      }
    | undefined;

  if (!ind) return null;

  const balancoLista: BalancoSecretariaItem[] =
    ind.balancoSecretarias && ind.balancoSecretarias.length > 0
      ? ind.balancoSecretarias
      : ind.topSecretariasCedentes.map((c) => {
          const rec = ind.topSecretariasSuplementadas.find((s) => s.orgao === c.orgao)?.valor ?? 0;
          const rem = Math.min(rec, c.valor);
          return {
            orgao: c.orgao,
            recebido: rec,
            anulado: c.valor,
            saldoLiquido: rec - c.valor,
            remanejadoNaPropriaPasta: rem,
            cedidoParaOutrasPastas: Math.max(0, c.valor - rem),
            recebidoDeOutrasPastas: Math.max(0, rec - rem),
            recursoNovo: 0,
            qtdRecebeu: 0,
            qtdCedeu: c.qtd,
          };
        });

  return (
    <>
      <section className="fg-audit-pro" aria-label="Pontos de atenção no orçamento">
        <div className="fg-audit-pro__head">
          <div>
            <span className="fg-audit-pro__kicker">Destaques em linguagem simples</span>
            <h2 className="fg-h2" style={{ marginTop: 2 }}>
              Pontos de atenção no orçamento
            </h2>
          </div>
          <span className="fg-cell-sub">Toque em um card para entender</span>
        </div>

        <div className="fg-audit-pro__grid">
          <button type="button" className="fg-audit-pro__card" onClick={() => setSelecionado('curva_abc')}>
            <div className="fg-audit-pro__top">
              <span className="fg-audit-pro__icon">
                <BarChart3 size={16} aria-hidden />
              </span>
              <span className="fg-audit-pro__tag">Maiores contratos</span>
            </div>
            <div className="fg-audit-pro__metric">
              {ind.top10Percentual.toLocaleString('pt-BR')}% <small>nas 10 maiores empresas</small>
            </div>
            <p className="fg-audit-pro__desc">
              10 contratadas somam <strong>{brlCompacto(ind.top10Valor)}</strong>; as 50 maiores somam{' '}
              <strong>{ind.top50Percentual.toLocaleString('pt-BR')}%</strong>.
            </p>
            <span className="fg-audit-pro__cta">
              Entender concentração <ArrowRight size={13} aria-hidden />
            </span>
          </button>

          <button type="button" className="fg-audit-pro__card" onClick={() => setSelecionado('dispensas')}>
            <div className="fg-audit-pro__top">
              <span className="fg-audit-pro__icon fg-audit-pro__icon--amber">
                <AlertCircle size={16} aria-hidden />
              </span>
              <span className="fg-audit-pro__tag">Contratação direta (2026)</span>
            </div>
            <div className="fg-audit-pro__metric">
              {brlCompacto(ind.contratacoesDiretas2026Valor)}{' '}
              <small>em {inteiro(ind.contratacoesDiretas2026Empresas)} empresas</small>
            </div>
            <p className="fg-audit-pro__desc">
              Contratos por dispensa de licitação ou fornecedor exclusivo.
            </p>
            <span className="fg-audit-pro__cta">
              Ver empresas <ArrowRight size={13} aria-hidden />
            </span>
          </button>

          <button type="button" className="fg-audit-pro__card" onClick={() => setSelecionado('decretos')}>
            <div className="fg-audit-pro__top">
              <span className="fg-audit-pro__icon fg-audit-pro__icon--blue">
                <ArrowRightLeft size={16} aria-hidden />
              </span>
              <span className="fg-audit-pro__tag">Trocas no orçamento</span>
            </div>
            <div className="fg-audit-pro__metric">
              {brlCompacto(ind.totalMovimentadoDecretos)} <small>em {QTD_DECRETOS} decretos</small>
            </div>
            <p className="fg-audit-pro__desc">
              Veja quanto cada área ganhou ou perdeu no saldo final.
            </p>
            <span className="fg-audit-pro__cta">
              Ver saldo por área <ArrowRight size={13} aria-hidden />
            </span>
          </button>

          <button type="button" className="fg-audit-pro__card" onClick={() => setSelecionado('lastro')}>
            <div className="fg-audit-pro__top">
              <span className="fg-audit-pro__icon fg-audit-pro__icon--emerald">
                <FileCheck2 size={16} aria-hidden />
              </span>
              <span className="fg-audit-pro__tag">Diário Oficial</span>
            </div>
            <div className="fg-audit-pro__metric">
              {inteiro(RESUMO_CONEXOES_OFICIAIS.totalConexoesDom)} <small>atos com CNPJ</small>
            </div>
            <p className="fg-audit-pro__desc">
              Empresas localizadas diretamente nos <strong>{QTD_PDFS_EXECUTIVO} PDFs oficiais</strong>.
            </p>
            <span className="fg-audit-pro__cta">
              Ver publicações <ArrowRight size={13} aria-hidden />
            </span>
          </button>
        </div>
      </section>

      <PainelRaioX
        aberto={selecionado !== null}
        onFechar={() => setSelecionado(null)}
        eyebrow="Como ler este número"
        titulo={
          selecionado === 'curva_abc'
            ? 'Concentração nos maiores contratos'
            : selecionado === 'dispensas'
            ? 'Contratações sem licitação ampla (Dispensa e Inexigibilidade)'
            : selecionado === 'decretos'
            ? 'Balanço real por Secretaria (Ganhou × Cedeu)'
            : 'Empresas localizadas no Diário Oficial'
        }
        rodape={
          selecionado === 'curva_abc' ? (
            <button
              type="button"
              className="fg-btn fg-btn--primary fg-btn--sm"
              onClick={() => navegarDePainel('/despesas?ano=todos', () => setSelecionado(null))}
            >
              <span>Abrir ranking das maiores contratadas →</span>
            </button>
          ) : selecionado === 'dispensas' ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="fg-btn fg-btn--primary fg-btn--sm"
                onClick={() => navegarDePainel(`/despesas?ano=2026&modalidade=${encodeURIComponent('Dispensa de Licitação')}`, () => setSelecionado(null))}
              >
                <span>Ver Dispensas (2026) →</span>
              </button>
              <button
                type="button"
                className="fg-btn fg-btn--sm"
                onClick={() => navegarDePainel(`/despesas?ano=2026&modalidade=${encodeURIComponent('Inexigibilidade')}`, () => setSelecionado(null))}
              >
                <span>Ver Inexigibilidades →</span>
              </button>
            </div>
          ) : selecionado === 'decretos' ? (
            <button
              type="button"
              className="fg-btn fg-btn--primary fg-btn--sm"
              onClick={() => navegarDePainel('/decretos?aba=decretos', () => setSelecionado(null))}
            >
              <span>Explorar os {QTD_DECRETOS} decretos →</span>
            </button>
          ) : (
            <button
              type="button"
              className="fg-btn fg-btn--primary fg-btn--sm"
              onClick={() => navegarDePainel('/despesas?visao=conexoes', () => setSelecionado(null))}
            >
              <span>Ver as {inteiro(RESUMO_CONEXOES_OFICIAIS.totalConexoesDom)} conexões →</span>
            </button>
          )
        }
      >
        {selecionado === 'curva_abc' && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="fg-sheet-item">
              <strong>O que mede a Curva ABC?</strong>
              <p className="fg-sheet-item__text">
                Mostra quanto do orçamento depende de poucos contratos estruturais (gestão hospitalar, coleta de lixo,
                ônibus e auxílio-alimentação). Concentração alta não equivale a irregularidade, mas indica onde a
                conferência de metas contratuais tem maior retorno público.
              </p>
            </div>
            <div className="fg-sheet-kpis">
              <div className="fg-sheet-kpi">
                <span>10 maiores recebedores</span>
                <strong>{brlCompacto(ind.top10Valor)}</strong>
                <small>{ind.top10Percentual.toLocaleString('pt-BR')}% do total externo</small>
              </div>
              <div className="fg-sheet-kpi">
                <span>50 maiores recebedores</span>
                <strong>{brlCompacto(ind.top50Valor)}</strong>
                <small>{ind.top50Percentual.toLocaleString('pt-BR')}% de {inteiro(RESUMO_CONEXOES_OFICIAIS.totalCredoresExternos)} empresas</small>
              </div>
            </div>
          </div>
        )}

        {selecionado === 'dispensas' && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="fg-sheet-item">
              <strong>Regra legal (Lei 14.133/2021)</strong>
              <p className="fg-sheet-item__text">
                A <strong>Inexigibilidade (Art. 74)</strong> aplica-se quando há inviabilidade de competição; a{' '}
                <strong>Dispensa (Art. 75)</strong> vale para pequeno valor ou emergência comprovada. Sinalizar esse
                recorte permite checar justificativa e preços sem presumir irregularidade.
              </p>
            </div>
            <div className="fg-sheet-kpis">
              <div className="fg-sheet-kpi">
                <span>Total direto em 2026</span>
                <strong>{brl(ind.contratacoesDiretas2026Valor)}</strong>
                <small>Dispensa + Inexigibilidade</small>
              </div>
              <div className="fg-sheet-kpi">
                <span>Fornecedores diretos</span>
                <strong>{inteiro(ind.contratacoesDiretas2026Empresas)}</strong>
                <small>Auditáveis por CNPJ</small>
              </div>
            </div>
          </div>
        )}

        {selecionado === 'decretos' && (
          <div style={{ display: 'grid', gap: 16 }}>
            {ind.topSecretariasSuplementadas.length > 0 && (
              <div className="fg-sheet-section">
                <div className="fg-sheet-section__head" style={{ color: '#047857' }}>
                  <TrendingUp size={14} aria-hidden />
                  <span>Áreas que mais receberam reforço bruto (Art. 1º)</span>
                </div>
                {ind.topSecretariasSuplementadas.map((s) => (
                  <div key={s.orgao} className="fg-sheet-item">
                    <div className="fg-sheet-item__top">
                      <strong>{s.orgao}</strong>
                      <span className="fg-tag">{s.qtd} dec.</span>
                      <strong className="fg-money" style={{ marginLeft: 'auto', color: '#047857' }}>
                        + {brlCompacto(s.valor)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="fg-sheet-section">
              <div className="fg-sheet-section__head" style={{ color: '#b91c1c' }}>
                <TrendingDown size={14} aria-hidden />
                <span>Áreas que mais tiveram verba anulada/cedida (Art. 2º) × Saldo Líquido</span>
              </div>
              <ListaSaldoLiquidoCedentes balanco={balancoLista} limite={8} />
            </div>
          </div>
        )}

        {selecionado === 'lastro' && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="fg-sheet-item">
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Scale size={15} aria-hidden />
                <span>Zero falso-positivo por CNPJ</span>
              </strong>
              <p className="fg-sheet-item__text" style={{ marginTop: 4 }}>
                Cada conexão exige o casamento exato dos <strong>14 dígitos do CNPJ</strong> entre o pagamento no TCE-SP
                e a página do PDF do Diário Oficial, com integridade verificada por hash <strong>SHA-256</strong>.
              </p>
            </div>
          </div>
        )}
      </PainelRaioX>
    </>
  );
}
