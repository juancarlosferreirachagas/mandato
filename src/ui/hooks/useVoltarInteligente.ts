/**
 * ============================================================================
 * NAVEGAÇÃO INTELIGENTE NO CELULAR: RESTAURAR POSIÇÃO EXATA & BOTÃO VOLTAR
 * Projeto: Fiscaliza Guarulhos
 * ============================================================================
 * 1. `GerenciadorRolagemInteligente`:
 *    - Ao abrir uma nova página (`PUSH`), posiciona no topo.
 *    - Ao apertar "Voltar" no celular ou no site (`POP`), devolve o cidadão
 *      EXATAMENTE para o mesmo ponto da lista/card onde ele estava (mesmo após
 *      o carregamento assíncrono dos dados!).
 * 2. `useVoltarComContexto`:
 *    - Volta no histórico real (`navigate(-1)`) preservando página, filtros e
 *      posição de rolagem, ou vai para a rota-mãe se entrou por link externo.
 * 3. `useFecharComVoltarMobile`:
 *    - Permite fechar gavetas (`PainelRaioX`) e janelas (`AreaDetalheModal`)
 *      com o gesto/botão físico "Voltar" do celular sem sair da página!
 * ============================================================================
 */

import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

const PREFIXO_SCROLL_KEY = 'fg_sc_k_';
const PREFIXO_SCROLL_URL = 'fg_sc_u_';

function lerScrollSalvo(key: string, urlKey: string): number {
  try {
    const porKey = sessionStorage.getItem(`${PREFIXO_SCROLL_KEY}${key}`);
    if (porKey !== null) return Number(porKey) || 0;
    const porUrl = sessionStorage.getItem(`${PREFIXO_SCROLL_URL}${urlKey}`);
    if (porUrl !== null) return Number(porUrl) || 0;
  } catch {
    // sessionStorage indisponível
  }
  return 0;
}

function salvarScrollAtual(key: string, urlKey: string, y: number) {
  try {
    const val = String(Math.max(0, Math.round(y)));
    sessionStorage.setItem(`${PREFIXO_SCROLL_KEY}${key}`, val);
    sessionStorage.setItem(`${PREFIXO_SCROLL_URL}${urlKey}`, val);
  } catch {
    // ignora
  }
}

export function GerenciadorRolagemInteligente() {
  const { pathname, search, key } = useLocation();
  const navType = useNavigationType();
  const rotaCompleta = `${pathname}${search}`;
  const ultimaRotaRef = useRef<string>(rotaCompleta);
  const ultimoPathRef = useRef<string>(pathname);
  const keyAtualRef = useRef<string>(key);
  const urlAtualRef = useRef<string>(rotaCompleta);

  keyAtualRef.current = key;
  urlAtualRef.current = rotaCompleta;

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  // Salva continuamente a altura exata da rolagem (leve, via requestAnimationFrame)
  useEffect(() => {
    let agendado = false;
    const aoRolar = () => {
      if (agendado) return;
      agendado = true;
      window.requestAnimationFrame(() => {
        agendado = false;
        if (!document.body.classList.contains('fg-lock')) {
          salvarScrollAtual(keyAtualRef.current, urlAtualRef.current, window.scrollY);
        }
      });
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  // Restaura posição ao voltar (POP) ou vai ao topo apenas quando muda de página em PUSH
  useEffect(() => {
    const mesmaRotaCompleta = ultimaRotaRef.current === rotaCompleta;
    const mesmoPathname = ultimoPathRef.current === pathname;
    ultimaRotaRef.current = rotaCompleta;
    ultimoPathRef.current = pathname;

    // Se um modal/gaveta apenas fechou mantendo a mesma URL, não mexe na rolagem!
    if (mesmaRotaCompleta) return;

    if (navType === 'POP') {
      const destinoY = lerScrollSalvo(key, rotaCompleta);
      let tentativas = 0;
      let cancelado = false;

      const tentarRestaurar = () => {
        if (cancelado) return;
        window.scrollTo({ top: destinoY, left: 0, behavior: 'auto' });
        const maxAtual = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (maxAtual < destinoY - 24 && tentativas < 22) {
          tentativas++;
          window.setTimeout(() => window.requestAnimationFrame(tentarRestaurar), 35);
        }
      };

      window.requestAnimationFrame(tentarRestaurar);
      return () => {
        cancelado = true;
      };
    }

    // Mudança apenas de filtro/aba na mesma página (ex.: ?ano=2025): mantém contexto visual;
    // Se mudou de página (?p=2) ou de rota (/despesas -> /credor), sobe suavemente ao topo.
    if (!mesmoPathname || search.includes('p=')) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [pathname, search, key, navType, rotaCompleta]);

  return null;
}

/** Volta exatamente para a tela, filtros e posição anteriores quando há histórico interno. */
export function useVoltarComContexto(rotaFallback: string) {
  const navigate = useNavigate();
  return useCallback(() => {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
    } else {
      navigate(rotaFallback);
    }
  }, [navigate, rotaFallback]);
}

/**
 * Sincroniza gavetas e modais em pilha (LIFO) com o botão físico/gesto "Voltar"
 * do celular Android/iOS: fecha apenas o painel do topo sem sair da página
 * e sem perder a posição exata de rolagem.
 */
interface ItemPilhaOverlay {
  token: string;
  fechar: () => void;
  fechadoPorPop: boolean;
}

const pilhaOverlays: ItemPilhaOverlay[] = [];
let listenerPopAtivo = false;
let ignorarProximosPops = 0;

function aoPopStateGlobal() {
  if (ignorarProximosPops > 0) {
    ignorarProximosPops--;
    return;
  }
  const topo = pilhaOverlays[pilhaOverlays.length - 1];
  if (!topo) return;
  topo.fechadoPorPop = true;
  pilhaOverlays.pop();
  topo.fechar();
}

export function useFecharComVoltarMobile(aberto: boolean, onFechar: () => void) {
  const onFecharRef = useRef(onFechar);
  onFecharRef.current = onFechar;

  useEffect(() => {
    if (!aberto) return;

    const token = `fg_ov_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const item: ItemPilhaOverlay = {
      token,
      fechar: () => onFecharRef.current(),
      fechadoPorPop: false,
    };

    pilhaOverlays.push(item);
    if (!listenerPopAtivo) {
      window.addEventListener('popstate', aoPopStateGlobal);
      listenerPopAtivo = true;
    }

    const estadoAtual = window.history.state || {};
    window.history.pushState({ ...estadoAtual, __fgOverlay: token }, '');

    return () => {
      const idx = pilhaOverlays.indexOf(item);
      if (idx >= 0) pilhaOverlays.splice(idx, 1);

      if (pilhaOverlays.length === 0 && listenerPopAtivo) {
        window.removeEventListener('popstate', aoPopStateGlobal);
        listenerPopAtivo = false;
      }

      if (!item.fechadoPorPop && window.history.state?.__fgOverlay === token) {
        ignorarProximosPops++;
        window.history.back();
      }
    };
  }, [aberto]);
}

/**
 * Navega a partir de dentro de uma gaveta/modal substituindo a entrada temporária
 * de histórico da gaveta, para que o botão "Voltar" na página de destino retorne
 * direto à lista anterior em um único toque.
 */
export function useNavegarDePainel() {
  const navigate = useNavigate();
  return useCallback(
    (destino: string, fecharPainel?: () => void) => {
      const emOverlay = Boolean(window.history.state?.__fgOverlay);
      fecharPainel?.();
      navigate(destino, { replace: emOverlay });
    },
    [navigate]
  );
}
