import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Info, X } from 'lucide-react';
import { despesasRepository, type DespesaPorArea } from '@/repositories/despesasRepository';
import { ehAreaSegurancaGcm, ehOrgaoPublicoOuFolha, NOTA_METODOLOGICA_GCM } from '@/domain/fontesOficiais';
import { useAsync } from '../hooks/useAsync';
import { useFecharComVoltarMobile, useNavegarDePainel } from '../hooks/useVoltarInteligente';
import { PLATAFORMA } from '@/domain/plataforma';
import { brl, brlCompacto, dataBr, formatarCnpj, inteiro, nomeLegivel } from '../format';
import { IconeArea } from './AreasOrcamento';

export function AreaDetalheModal({
  area,
  ano,
  mes,
  onClose,
}: {
  area: DespesaPorArea;
  ano: number | null;
  mes?: number | null;
  onClose: () => void;
}) {
  const [ocultarOrgaosEFolha, setOcultarOrgaosEFolha] = useState(false);
  const navegarDePainel = useNavegarDePainel();
  useFecharComVoltarMobile(true, onClose);

  // Carrega até 60 recebedores para que o toggle "Ocultar órgãos públicos e folha" seja instantâneo (0 ms)
  const { data, loading, error } = useAsync(
    () => despesasRepository.credoresPorArea(area.area, { ano, mes }, 60),
    [area.area, ano, mes]
  );

  useEffect(() => {
    document.body.classList.add('fg-lock');
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => {
      document.body.classList.remove('fg-lock');
      window.removeEventListener('keydown', aoTeclar);
    };
  }, [onClose]);

  const { visiveis, ocultosQtd } = useMemo(() => {
    const base = data ?? [];
    let qtdPub = 0;
    for (const c of base) {
      if (c.orgao_publico ?? ehOrgaoPublicoOuFolha(c.credor, c.cnpj_credor, c.repasse_interno)) {
        qtdPub++;
      }
    }
    const filtrados = ocultarOrgaosEFolha
      ? base.filter((c) => !(c.orgao_publico ?? ehOrgaoPublicoOuFolha(c.credor, c.cnpj_credor, c.repasse_interno)))
      : base;
    return { visiveis: filtrados.slice(0, 30), ocultosQtd: qtdPub };
  }, [data, ocultarOrgaosEFolha]);

  const porMorador = Math.round(area.total_liquido / PLATAFORMA.populacao);
  const maxVal = Math.max(...(visiveis.map((c) => c.total_liquido) ?? [1]), 1);
  const periodoTxt = ano ? `em ${ano}` : 'em 2025–2026';
  const ehGcm = ehAreaSegurancaGcm(area.area);

  return (
    <div
      className="fg-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes da área ${area.area}`}
      onClick={onClose}
    >
      <div className="fg-modal__dialog fg-modal__dialog--wide" onClick={(e) => e.stopPropagation()}>
        <div className="fg-modal__head">
          <div>
            <span className="fg-eyebrow" style={{ marginBottom: 6 }}>
              <IconeArea area={area.area} size={14} />
              <span>Detalhes da área</span>
            </span>
            <h2 className="fg-modal__title">{area.area}</h2>
            <p className="fg-modal__sub">{area.explicacao_pratica}</p>
          </div>
          <button type="button" className="fg-modal__close" onClick={onClose} aria-label="Fechar janela">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="fg-modal__kpis">
          <div>
            <div className="fg-modal__kpi-lbl">Total pago</div>
            <div className="fg-modal__kpi-val">{brlCompacto(area.total_liquido)}</div>
            <div className="fg-modal__kpi-hint">{brl(area.total_liquido)}</div>
          </div>
          <div>
            <div className="fg-modal__kpi-lbl">Por morador</div>
            <div className="fg-modal__kpi-val fg-modal__kpi-val--green">R$ {inteiro(porMorador)}</div>
            <div className="fg-modal__kpi-hint">{periodoTxt}</div>
          </div>
          <div>
            <div className="fg-modal__kpi-lbl">Pagamentos</div>
            <div className="fg-modal__kpi-val fg-modal__kpi-val--blue">{inteiro(area.qtd_pagamentos)}</div>
            <div className="fg-modal__kpi-hint">liquidados no TCE-SP</div>
          </div>
          <div>
            <div className="fg-modal__kpi-lbl">Recebedores</div>
            <div className="fg-modal__kpi-val">{inteiro(area.qtd_credores)}</div>
            <div className="fg-modal__kpi-hint">empresas, entidades ou órgãos</div>
          </div>
        </div>

        <div className="fg-modal__body">
          {ehGcm && (
            <div className="fg-fx-gcm-note" role="note">
              <Info size={15} aria-hidden />
              <span>{NOTA_METODOLOGICA_GCM}</span>
            </div>
          )}

          <div className="fg-modal__list-head">
            <strong>Quem mais recebeu nesta área</strong>
            <span className="muted small">
              {ocultarOrgaosEFolha
                ? `Top ${visiveis.length} empresas e entidades`
                : `Top ${visiveis.length} maiores recebedores`}
            </span>
          </div>

          <label className="fg-fx-toggle">
            <input
              type="checkbox"
              checked={ocultarOrgaosEFolha}
              onChange={(e) => setOcultarOrgaosEFolha(e.target.checked)}
            />
            <span className="fg-fx-toggle__track" aria-hidden>
              <span className="fg-fx-toggle__thumb" />
            </span>
            <span className="fg-fx-toggle__text">
              Ocultar órgãos públicos e folha (ver apenas empresas e entidades)
              {ocultosQtd > 0 && (
                <small style={{ display: 'block' }}>
                  Oculta Secretarias, Prefeitura, Câmara, IPREM, INSS e Tribunais ({ocultosQtd} no ranking desta área)
                </small>
              )}
            </span>
          </label>

          {loading && <p className="muted">Carregando fornecedores desta área…</p>}
          {error && <p className="alert alert--error">{error.message}</p>}

          {data && visiveis.length === 0 && !loading && (
            <p className="muted">Nenhum fornecedor externo encontrado para este recorte.</p>
          )}

          {data && visiveis.length > 0 && (
            <div className="fg-modal__list">
              {visiveis.map((c, idx) => {
                const pctArea = area.total_liquido > 0 ? ((c.total_liquido / area.total_liquido) * 100).toFixed(1) : '0';
                const largura = Math.max(3, Math.round((c.total_liquido / maxVal) * 100));
                const ehPub = c.orgao_publico ?? ehOrgaoPublicoOuFolha(c.credor, c.cnpj_credor, c.repasse_interno);
                return (
                  <button
                    key={c.chave}
                    type="button"
                    onClick={() => navegarDePainel(`/despesas/credor/${c.chave}`, onClose)}
                    className="fg-modal__item"
                    style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                  >
                    <div className="fg-modal__item-top">
                      <span className="fg-modal__item-name">
                        {idx + 1}. {nomeLegivel(c.credor)}
                        {ehPub && (
                          <span className="fg-tag fg-tag--warn" style={{ marginLeft: 8, fontWeight: 700 }}>
                            Órgão público / Folha
                          </span>
                        )}
                      </span>
                      <span className="fg-modal__item-val">{brlCompacto(c.total_liquido)}</span>
                    </div>

                    <div className="fg-modal__bar" aria-hidden>
                      <div className="fg-modal__bar-fill" style={{ width: `${largura}%` }} />
                    </div>

                    <div className="fg-modal__item-meta">
                      <span>
                        {c.cnpj_credor ? `CNPJ ${formatarCnpj(c.cnpj_credor)} · ` : 'Pessoa física (LGPD) · '}
                        {inteiro(c.qtd)} pag. · {pctArea}% da área · Último {dataBr(c.ultimo_pagamento)}
                      </span>
                      <span className="fg-modal__item-cta">
                        Abrir dossiê <ArrowUpRight size={13} aria-hidden />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
