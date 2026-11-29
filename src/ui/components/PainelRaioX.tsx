/**
 * ============================================================================
 * PAINEL DESLIZANTE (SLIDE-OVER NO DESKTOP · BOTTOM SHEET NO MOBILE)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Renderizado via Portal em `document.body` com pilha LIFO para a tecla Esc e
 * trava de rolagem por contagem de referência — permite abrir a consulta da
 * Receita Federal por cima do Raio-X da empresa sem conflito de scroll ou Esc.
 * ============================================================================
 */

import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useFecharComVoltarMobile } from '../hooks/useVoltarInteligente';

interface PainelRaioXProps {
  aberto: boolean;
  onFechar: () => void;
  eyebrow?: string;
  titulo: string;
  subtitulo?: string;
  rodape?: ReactNode;
  children: ReactNode;
}

const pilhaFechamento: Array<() => void> = [];
let listenerEscRegistrado = false;

function aoPressionarEscGlobal(e: KeyboardEvent) {
  if (e.key !== 'Escape' || pilhaFechamento.length === 0) return;
  e.stopPropagation();
  const topo = pilhaFechamento[pilhaFechamento.length - 1];
  topo?.();
}

export function PainelRaioX({
  aberto,
  onFechar,
  eyebrow,
  titulo,
  subtitulo,
  rodape,
  children,
}: PainelRaioXProps) {
  useFecharComVoltarMobile(aberto, onFechar);

  useEffect(() => {
    if (!aberto) return;

    pilhaFechamento.push(onFechar);
    document.body.classList.add('fg-lock');
    if (!listenerEscRegistrado) {
      window.addEventListener('keydown', aoPressionarEscGlobal);
      listenerEscRegistrado = true;
    }

    return () => {
      const idx = pilhaFechamento.lastIndexOf(onFechar);
      if (idx >= 0) pilhaFechamento.splice(idx, 1);
      if (pilhaFechamento.length === 0) {
        document.body.classList.remove('fg-lock');
        if (listenerEscRegistrado) {
          window.removeEventListener('keydown', aoPressionarEscGlobal);
          listenerEscRegistrado = false;
        }
      }
    };
  }, [aberto, onFechar]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {aberto && (
        <motion.div
          className="fg-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onFechar}
          role="dialog"
          aria-modal="true"
          aria-label={titulo}
        >
          <motion.aside
            className="fg-sheet-panel"
            initial={{ x: 24, y: 18, opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={{ x: 20, y: 16, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="fg-sheet-handle" aria-hidden>
              <span />
            </div>

            <header className="fg-sheet-head">
              <div style={{ minWidth: 0 }}>
                {eyebrow && <div className="fg-sheet-eyebrow">{eyebrow}</div>}
                <h2 className="fg-sheet-title">{titulo}</h2>
                {subtitulo && <p className="fg-sheet-sub">{subtitulo}</p>}
              </div>
              <button
                type="button"
                className="fg-sheet-close"
                onClick={onFechar}
                aria-label="Fechar painel"
              >
                <X size={18} aria-hidden />
              </button>
            </header>

            <div className="fg-sheet-body">{children}</div>

            {rodape && <footer className="fg-sheet-foot">{rodape}</footer>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
