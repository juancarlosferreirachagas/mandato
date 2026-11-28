/**
 * ============================================================================
 * DRAWER & BOTÃO DE CONSULTA À RECEITA FEDERAL (SÓCIOS / QSA E CNAE)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Abre sem tirar o cidadão da tela, consulta a BrasilAPI sob demanda com cache
 * de 7 dias em localStorage e oferece links diretos ao PNCP e ao CEIS/CNEP.
 * ============================================================================
 */

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  consultarReceitaFederalCnpj,
  ErroConsultaReceita,
  formatarCodigoCnae,
  limparCnpj14,
  type DadosReceitaFederalCnpj,
} from '@/services/receitaFederalService';
import { urlConsultaCnpj } from '@/domain/plataforma';
import { urlBuscaPncp, urlSancoesCeisCnep } from '@/domain/fontesOficiais';
import { PainelRaioX } from './PainelRaioX';
import { brl, dataBr, formatarCnpj, nomeLegivel } from '../format';

export function BotaoReceitaFederal({
  cnpj,
  nomeEmpresa,
  compacto = false,
  onAbrir,
}: {
  cnpj?: string | null;
  nomeEmpresa?: string;
  compacto?: boolean;
  onAbrir: (alvo: { cnpj: string; nome?: string }) => void;
}) {
  const limpo = limparCnpj14(cnpj);
  if (!limpo) return null;

  return (
    <button
      type="button"
      className={`fg-btn fg-btn--sm fg-rf-trigger${compacto ? ' fg-rf-trigger--chip' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onAbrir({ cnpj: limpo, nome: nomeEmpresa });
      }}
      title="Consultar quadro societário (QSA), capital social e CNAE na Receita Federal"
    >
      <Building2 size={13} aria-hidden />
      <span>{compacto ? 'Receita Federal (Sócios e CNAE)' : 'Consultar Receita Federal (Sócios e CNAE)'}</span>
    </button>
  );
}

export function ReceitaFederalDrawer({
  alvo,
  onFechar,
}: {
  alvo: { cnpj: string; nome?: string } | null;
  onFechar: () => void;
}) {
  const [dados, setDados] = useState<DadosReceitaFederalCnpj | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<ErroConsultaReceita | null>(null);
  const [ciclo, setCiclo] = useState(0);

  const cnpjLimpo = limparCnpj14(alvo?.cnpj);

  useEffect(() => {
    if (!cnpjLimpo) {
      setDados(null);
      setErro(null);
      return;
    }

    let cancelado = false;
    setCarregando(true);
    setErro(null);

    consultarReceitaFederalCnpj(cnpjLimpo, { forcarAtualizacao: ciclo > 0 })
      .then((res) => {
        if (!cancelado) setDados(res);
      })
      .catch((e) => {
        if (!cancelado) {
          setErro(
            e instanceof ErroConsultaReceita
              ? e
              : new ErroConsultaReceita('Falha ao consultar CNPJ.', 'REDE')
          );
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [cnpjLimpo, ciclo]);

  const linkOficialReceita = urlConsultaCnpj(cnpjLimpo);
  const linkPncp = urlBuscaPncp(cnpjLimpo);
  const linkCeisCnep = urlSancoesCeisCnep(cnpjLimpo);

  return (
    <PainelRaioX
      aberto={Boolean(cnpjLimpo)}
      onFechar={onFechar}
      eyebrow="Receita Federal · Cadastro Nacional da Pessoa Jurídica"
      titulo={
        dados
          ? nomeLegivel(dados.razaoSocial)
          : alvo?.nome
          ? nomeLegivel(alvo.nome)
          : 'Consultando Receita Federal…'
      }
      subtitulo={cnpjLimpo ? `CNPJ ${formatarCnpj(cnpjLimpo)}` : undefined}
      rodape={
        cnpjLimpo ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', width: '100%', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a
                href={linkPncp}
                target="_blank"
                rel="noopener noreferrer"
                className="fg-btn fg-btn--primary fg-btn--sm"
              >
                <span>Buscar no PNCP ↗</span>
              </a>
              <a
                href={linkCeisCnep}
                target="_blank"
                rel="noopener noreferrer"
                className="fg-btn fg-btn--gov fg-btn--sm"
              >
                <ShieldAlert size={13} aria-hidden />
                <span>Checar sanções no CEIS/CNEP ↗</span>
              </a>
            </div>
            {linkOficialReceita && (
              <a
                href={linkOficialReceita}
                target="_blank"
                rel="noopener noreferrer"
                className="fg-btn fg-btn--sm"
              >
                <span>Cartão CNPJ (.gov.br)</span>
                <ExternalLink size={12} aria-hidden />
              </a>
            )}
          </div>
        ) : undefined
      }
    >
      {carregando && !dados && (
        <div className="fg-rf__estado" role="status">
          <RefreshCw size={18} className="fg-spin" aria-hidden />
          <span>Consultando base pública da Receita Federal (BrasilAPI)…</span>
        </div>
      )}

      {erro && !dados && (
        <div className="fg-rf">
          <div className="fg-rf__erro" role="alert">
            <AlertCircle size={18} aria-hidden />
            <div>
              <strong>Consulta indisponível no momento</strong>
              <p>{erro.message}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <button
                  type="button"
                  className="fg-btn fg-btn--sm"
                  onClick={() => setCiclo((c) => c + 1)}
                >
                  <RefreshCw size={13} aria-hidden />
                  <span>Tentar novamente</span>
                </button>
                {linkOficialReceita && (
                  <a
                    href={linkOficialReceita}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fg-btn fg-btn--primary fg-btn--sm"
                  >
                    <span>Abrir direto na Receita Federal ↗</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {dados && (
        <div className="fg-rf">
          {dados.cacheExpiradoFallback && (
            <div className="fg-rf__aviso">
              <AlertCircle size={15} aria-hidden />
              <span>Exibindo última consulta salva no seu dispositivo (a API pública limitou novas requisições agora).</span>
            </div>
          )}

          {/* Grade principal de dados cadastrais */}
          <dl className="fg-rf__grid">
            <div className="fg-rf__campo">
              <dt>Razão Social</dt>
              <dd>
                {dados.razaoSocial}
                {dados.nomeFantasia && dados.nomeFantasia.toUpperCase() !== dados.razaoSocial.toUpperCase() && (
                  <div className="fg-rf__muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>
                    Nome fantasia: {dados.nomeFantasia}
                  </div>
                )}
              </dd>
            </div>

            <div className="fg-rf__campo">
              <dt>Situação Cadastral</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className={`fg-badge ${dados.ativa ? 'fg-badge--emerald' : 'fg-badge--red'}`}>
                  {dados.ativa && <CheckCircle2 size={12} aria-hidden />}
                  {dados.situacaoCadastral}
                </span>
                {dados.dataSituacaoCadastral && (
                  <span className="fg-rf__muted" style={{ fontSize: '0.78rem' }}>
                    desde {dataBr(dados.dataSituacaoCadastral)}
                  </span>
                )}
              </dd>
            </div>

            <div className="fg-rf__campo">
              <dt>Data de Abertura</dt>
              <dd>{dados.dataAbertura ? dataBr(dados.dataAbertura) : 'Não informada'}</dd>
            </div>

            <div className="fg-rf__campo">
              <dt>Porte</dt>
              <dd>
                {dados.porte}
                {dados.naturezaJuridica && (
                  <div className="fg-rf__muted" style={{ fontSize: '0.76rem', marginTop: 2 }}>
                    {dados.naturezaJuridica}
                  </div>
                )}
              </dd>
            </div>

            <div className="fg-rf__campo">
              <dt>Capital Social</dt>
              <dd style={{ fontFamily: 'var(--font-mono)' }}>
                {dados.capitalSocial > 0 ? brl(dados.capitalSocial) : 'Não aplicável / Sem fins lucrativos'}
              </dd>
            </div>

            <div className="fg-rf__campo">
              <dt>Município / UF</dt>
              <dd>{dados.municipio ? `${dados.municipio} / ${dados.uf}` : dados.uf || 'Não informado'}</dd>
            </div>
          </dl>

          {/* CNAE Principal e CNAEs Secundários (recolhível) */}
          <div className="fg-sheet-section">
            <div className="fg-sheet-section__head">
              <Briefcase size={14} aria-hidden />
              <span>Atividade Econômica (CNAE)</span>
            </div>

            {dados.cnaePrincipal ? (
              <div className="fg-sheet-item">
                <div className="fg-sheet-item__top">
                  <span className="fg-badge fg-badge--navy">CNAE Principal</span>
                  <code style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                    {formatarCodigoCnae(dados.cnaePrincipal.codigo)}
                  </code>
                </div>
                <p className="fg-sheet-item__text" style={{ marginTop: 4, fontWeight: 600, color: '#0f172a' }}>
                  {dados.cnaePrincipal.descricao}
                </p>
              </div>
            ) : (
              <p className="fg-cell-sub">CNAE principal não informado na base pública.</p>
            )}

            {dados.cnaesSecundarios.length > 0 && (
              <details className="fg-rf__details">
                <summary>
                  Ver CNAEs secundários ({dados.cnaesSecundarios.length}{' '}
                  {dados.cnaesSecundarios.length === 1 ? 'atividade' : 'atividades'})
                </summary>
                <ul className="fg-rf__lista">
                  {dados.cnaesSecundarios.map((c) => (
                    <li key={c.codigo}>
                      <strong>{formatarCodigoCnae(c.codigo)}</strong> — {c.descricao}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          {/* Quadro de Sócios e Administradores (QSA) */}
          <div className="fg-sheet-section">
            <div className="fg-sheet-section__head">
              <Users size={14} aria-hidden />
              <span>Quadro de Sócios e Administradores — QSA ({dados.qsa.length})</span>
            </div>

            {dados.qsa.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {dados.qsa.map((s, idx) => (
                  <div key={`${s.nome_socio}-${idx}`} className="fg-sheet-item">
                    <div className="fg-sheet-item__top">
                      <strong>{nomeLegivel(s.nome_socio)}</strong>
                      <span className="fg-tag">{s.qualificacao_socio}</span>
                    </div>
                    {(s.data_entrada_sociedade || s.faixa_etaria) && (
                      <div className="fg-cell-sub" style={{ marginTop: 3 }}>
                        {s.data_entrada_sociedade ? `Entrada: ${dataBr(s.data_entrada_sociedade)}` : ''}
                        {s.data_entrada_sociedade && s.faixa_etaria ? ' · ' : ''}
                        {s.faixa_etaria ? `Faixa etária: ${s.faixa_etaria}` : ''}
                      </div>
                    )}
                  </div>
                ))}
                <p className="fg-rf__lgpd">
                  Dados societários públicos da Receita Federal (CPFs dos sócios já vêm ocultados na origem em conformidade com a LGPD).
                </p>
              </div>
            ) : (
              <div className="fg-sheet-item">
                <p className="fg-sheet-item__text">
                  Sem sócios listados no QSA público (comum em S/A de capital aberto, órgãos públicos, bancos estatais
                  ou associações sem fins lucrativos).
                </p>
              </div>
            )}

            <div className="fg-rf__rodape-dados">
              <span>
                Fonte: Receita Federal via BrasilAPI ·{' '}
                {dados.origemCache ? 'Cache local válido (7 dias)' : 'Consultado agora'} ·{' '}
                {dataBr(dados.obtidoEmIso.slice(0, 10))}
              </span>
              <button
                type="button"
                className="fg-rf__atualizar"
                disabled={carregando}
                onClick={() => setCiclo((c) => c + 1)}
              >
                {carregando ? 'Atualizando…' : 'Atualizar consulta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </PainelRaioX>
  );
}
