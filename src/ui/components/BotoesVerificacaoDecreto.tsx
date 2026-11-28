/**
 * ============================================================================
 * CONTROLES DE DUPLA VERIFICAÇÃO OFICIAL PARA DECRETOS (.GOV.BR + COPIAR Nº/SEI)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 */

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { URLS_VERIFICACAO_OFICIAL } from '@/domain/fontesOficiais';

function copiarTextoSeguro(texto: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(texto);
  }
  return new Promise((resolve) => {
    const area = document.createElement('textarea');
    area.value = texto;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch {
      // fallback silencioso
    }
    document.body.removeChild(area);
    resolve();
  });
}

export function BotoesVerificacaoDecreto({
  numeroDecreto,
  processoSei,
  tamanho = 'sm',
}: {
  numeroDecreto: string;
  processoSei?: string | null;
  tamanho?: 'sm' | 'md';
}) {
  const [copiado, setCopiado] = useState(false);

  const limpoNum = numeroDecreto.replace(/^Decreto\s*(?:Executivo\s*|Municipal\s*)?(?:nº\s*)?/i, '').trim();
  const textoParaCopiar = processoSei
    ? `Decreto ${limpoNum} · SEI ${processoSei}`
    : `Decreto ${limpoNum}`;

  const aoCopiar = async () => {
    await copiarTextoSeguro(textoParaCopiar);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2200);
  };

  const clsTam = tamanho === 'sm' ? ' fg-btn--sm' : '';

  return (
    <>
      <a
        href={URLS_VERIFICACAO_OFICIAL.domGuarulhos}
        target="_blank"
        rel="noopener noreferrer"
        className={`fg-btn fg-btn--gov${clsTam}`}
        title="Abrir portal oficial do Diário Oficial de Guarulhos (.gov.br) para conferir na origem"
      >
        <span>Conferir no .gov.br ↗</span>
      </a>

      <button
        type="button"
        onClick={aoCopiar}
        className={`fg-btn fg-btn--ghost-copy${clsTam}${copiado ? ' is-copied' : ''}`}
        title={`Copiar "${textoParaCopiar}" para validar no portal oficial`}
        aria-live="polite"
      >
        {copiado ? (
          <>
            <Check size={13} aria-hidden />
            <span>Copiado!</span>
          </>
        ) : (
          <>
            <Copy size={13} aria-hidden />
            <span>Copiar nº do decreto / SEI</span>
          </>
        )}
      </button>
    </>
  );
}
