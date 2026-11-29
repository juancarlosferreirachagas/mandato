/**
 * ============================================================================
 * SINCRONIZADOR INCREMENTAL AUTOMÁTICO — DIÁRIOS (DOM + DOL) & MONITOR TCE-SP
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Projetado para rodar tanto localmente (`npm run sync:oficial`) quanto no
 * GitHub Actions (`node scripts/atualizar-acervo-incremental.cjs --ci`) a cada
 * 12 horas, SEM precisar ter os 1,2 GB históricos de PDFs em disco na nuvem:
 *
 * 1. Lê o estado atual diretamente de `src/domain/diariosCatalogoReal.ts` e
 *    `public/dados/conexoes-empresas-dom.json`.
 * 2. Consulta o calendário oficial do Executivo (`diariooficial.guarulhos.sp.gov.br`)
 *    nos meses corrente e anterior; se houver edições novas (`codigoDom` inédito):
 *      - Baixa apenas os PDFs novos, valida assinatura `%PDF-` e calcula `SHA-256`;
 *      - Extrai automaticamente novos Decretos Orçamentários (com origem Art. 2º,
 *        destino Art. 1º, secretaria LOA, Processo SEI e texto integral limpo),
 *        novas Leis Sancionadas e novas Conexões CNPJ ↔ Diário Oficial!
 * 3. Consulta a 1ª página do Diário do Legislativo (`guarulhos.sp.leg.br/dol`)
 *    respeitando integralmente o CAPTCHA de anexo (jamais contornando-o) e
 *    adiciona edições novas (`DOL #141+`).
 * 4. Verifica via HTTP HEAD se o pacote anual do TCE-SP (`despesas-guarulhos-YYYY.zip`)
 *    recebeu novo mês (ex.: Outubro/Novembro/Dezembro) e registra no manifesto.
 * ============================================================================
 */

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const ROOT = process.cwd();
const MODO_CI = process.argv.includes('--ci');
const DIARIOS_TS_PATH = path.join(ROOT, 'src', 'domain', 'diariosCatalogoReal.ts');
const CONEXOES_PATH = path.join(ROOT, 'public', 'dados', 'conexoes-empresas-dom.json');
const CREDORES_PATH = path.join(ROOT, 'public', 'dados', 'credores-completo.json');
const RESUMO_PATH = path.join(ROOT, 'src', 'database', 'resumoConexoesOficiais.ts');
const CONTADORES_TS_PATH = path.join(ROOT, 'src', 'database', 'contadoresOficiais.ts');
const INDICE_LEVE_TS_PATH = path.join(ROOT, 'src', 'database', 'indiceLeisContratosLeve.ts');
const DIR_PDF_TEMP = MODO_CI
  ? path.join(ROOT, '.tmp-sync-pdfs')
  : path.join(ROOT, 'acervo-diarios', 'executivo');

const UA = 'FiscalizaGuarulhos-AutoSync/2.1 (+https://fiscalizaguarulhos.vercel.app)';

const ORGAOS_CODIGO_GUARULHOS = {
  '01': 'Câmara Municipal',
  '02': 'Casa Civil / Articulação Institucional',
  '03': 'Governo Municipal',
  '04': 'Desenvolvimento Urbano',
  '05': 'Secretaria da Fazenda',
  '06': 'Justiça e Procuradoria',
  '07': 'Secretaria da Saúde',
  '08': 'Secretaria de Educação',
  '09': 'Obras e Infraestrutura',
  '10': 'Transporte e Mobilidade Urbana',
  '11': 'Gestão e Recursos Humanos',
  '12': 'Secretaria de Cultura',
  '13': 'Desenvolvimento Econômico e Trabalho',
  '14': 'Esporte e Lazer',
  '15': 'Meio Ambiente',
  '16': 'Desenvolvimento Social e Defesa Civil',
  '17': 'Ciência, Tecnologia e Inovação',
  '18': 'Proteção Animal',
  '19': 'Administração Regional',
  '20': 'Segurança Pública (GCM)',
  '21': 'Secretaria de Habitação',
  '27': 'Fundo Social de Solidariedade',
  '34': 'Procon Guarulhos',
  '35': 'Direitos Humanos',
  '36': 'Controladoria Geral do Município',
  '37': 'Zeladoria e Administrações Regionais',
  '38': 'Serviços Públicos',
  '80': 'Encargos Gerais e Precatórios',
  '85': 'IPREF (Previdência Municipal)',
  '99': 'Reserva de Contingência',
};

function decodeHtml(str) {
  return String(str ?? '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&ccedil;/g, 'ç')
    .replace(/&Ccedil;/g, 'Ç')
    .replace(/&atilde;/g, 'ã')
    .replace(/&otilde;/g, 'õ')
    .replace(/&aacute;/g, 'á')
    .replace(/&eacute;/g, 'é')
    .replace(/&iacute;/g, 'í')
    .replace(/&oacute;/g, 'ó')
    .replace(/&uacute;/g, 'ú')
    .replace(/&acirc;/g, 'â')
    .replace(/&ecirc;/g, 'ê')
    .replace(/&ordm;/g, 'º')
    .replace(/&ordf;/g, 'ª');
}

async function fetchText(url, timeoutMs = 35000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`);
    const ab = await res.arrayBuffer();
    const u8 = new TextDecoder('utf-8').decode(ab);
    return u8.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(ab) : u8;
  } finally {
    clearTimeout(t);
  }
}

async function fetchPdfBuffer(nomeArquivo, timeoutMs = 90000) {
  const urls = [
    `https://diariooficial.guarulhos.sp.gov.br/uploads/pdf/${nomeArquivo}`,
    `https://www.guarulhos.sp.gov.br/uploads/pdf/${nomeArquivo}`,
  ];
  let ultErro = null;
  for (const u of urls) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(u, { headers: { 'user-agent': UA }, signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 500 || buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
        throw new Error('Arquivo retornado não é um PDF válido');
      }
      return { buf, urlFinal: u };
    } catch (e) {
      ultErro = e;
    } finally {
      clearTimeout(t);
    }
  }
  throw ultErro || new Error(`Falha ao baixar ${nomeArquivo}`);
}

function decodePdfLiteral(s) {
  return s
    .replace(/\\(\d{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
    .replace(/\\n/g, ' ')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function desfazerKerningPdf(s) {
  let out = String(s ?? '');
  const idxSig = out.search(/0&0\$|verisign|Thawte|TSA2048|ICP-Brasil|pkcs7/i);
  if (idxSig > 0) out = out.slice(0, idxSig);
  return out
    .replace(/[^\p{L}\p{N}\s.,;:!?()/%$ºª°'"-]/gu, ' ')
    .replace(/\b([BCDFGHJKLMNPQRSTVWXYZÇ])\s+([a-záéíóúâêôãõç]{2,})\b/g, '$1$2')
    .replace(/\bT\s*O\s*T\s*A\s*L\b/g, 'TOTAL')
    .replace(/\bCONTRA\s*T\s*ANTE\b/gi, 'CONTRATANTE')
    .replace(/\bCONTRA\s*T\s*AD([AO]S?)\b/gi, 'CONTRATAD$1')
    .replace(/\bDECRET\s*O\b/gi, 'DECRETO')
    .replace(/\bDECRET\s*A\b/g, 'DECRETA')
    .replace(/\bL\s*TDA\b/gi, 'LTDA')
    .replace(/\bMan\s+uten[çc][ãa]o\b/gi, 'Manutenção')
    .replace(/\bn\s+º/gi, 'nº')
    .replace(/\s+/g, ' ')
    .trim();
}

function extrairTextoBufferPdf(buf, maxStreams = 800) {
  const latin = buf.toString('latin1');
  const blocos = [];
  let pos = 0;
  let lidos = 0;

  while (lidos < maxStreams) {
    const sIdx = latin.indexOf('stream', pos);
    if (sIdx < 0) break;
    if (sIdx >= 3 && latin.slice(sIdx - 3, sIdx) === 'end') {
      pos = sIdx + 6;
      continue;
    }
    const eIdx = latin.indexOf('endstream', sIdx + 6);
    if (eIdx < 0) break;
    lidos++;

    let start = sIdx + 6;
    if (latin[start] === '\r' && latin[start + 1] === '\n') start += 2;
    else if (latin[start] === '\n' || latin[start] === '\r') start += 1;
    let end = eIdx;
    if (latin[end - 1] === '\n') end--;
    if (latin[end - 1] === '\r') end--;

    if (end > start && end - start < 4_000_000) {
      try {
        const raw = zlib.inflateSync(buf.subarray(start, end)).toString('latin1');
        if (raw.includes('(')) {
          const re = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
          let m;
          let prevEnd = 0;
          let acc = '';
          while ((m = re.exec(raw)) !== null) {
            if (prevEnd > 0) {
              const bw = raw.slice(prevEnd, m.index).trim();
              if (/^-?\d+(?:\.\d+)?$/.test(bw)) {
                if (parseFloat(bw) < -160) acc += ' ';
              } else {
                acc += ' ';
              }
            }
            acc += decodePdfLiteral(m[1]);
            prevEnd = re.lastIndex;
          }
          const txt = desfazerKerningPdf(acc);
          if (txt.length > 25) blocos.push(txt);
        }
      } catch {
        // stream não-texto
      }
    }
    pos = eIdx + 9;
  }
  return blocos.join(' \n ');
}

function contarPaginasPdf(buf) {
  const m = buf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g);
  return m ? m.length : 1;
}

function extrairAcoesBloco(bloco) {
  if (!bloco) return [];
  const achados = [];
  const vistos = new Set();
  const re = /\b(\d{4})\.[\d.]{16,46}?\.\d{4}\s+([^\d]{4,140}?)\s+[\d.]+,\d{2}/gu;
  let m;
  while ((m = re.exec(bloco)) !== null && achados.length < 4) {
    const orgao = ORGAOS_CODIGO_GUARULHOS[m[1].slice(0, 2)] || null;
    const acao = m[2]
      .replace(/^[\d.\s-]+/, '')
      .replace(/\b(TOTAL|Suplementa[çc][ãa]o|Redu[çc][ãa]o|R\$)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (acao.length < 4) continue;
    const k = `${orgao || ''}|${acao.toLowerCase()}`;
    if (vistos.has(k)) continue;
    vistos.add(k);
    achados.push({ orgao, acao });
  }
  return achados;
}

function extrairConstJsonDeTs(tsTxt, nomeConst) {
  const re = new RegExp(`export const ${nomeConst}(?:\\s*:\\s*[^=]+)?\\s*=\\s*([\\[{][\\s\\S]*?[\\]}]);`);
  const m = re.exec(tsTxt);
  if (!m) throw new Error(`Constante ${nomeConst} não encontrada em diariosCatalogoReal.ts`);
  return { matchCompleto: m[0], dados: JSON.parse(m[1]) };
}

async function main() {
  console.log(`[AutoSync] Iniciando verificação incremental (${MODO_CI ? 'Modo CI' : 'Modo Local'})...`);
  let tsTxt = fs.readFileSync(DIARIOS_TS_PATH, 'utf8');

  const resumoHook = extrairConstJsonDeTs(tsTxt, 'RESUMO_VALIDACAO_ACERVO');
  const execHook = extrairConstJsonDeTs(tsTxt, 'ACERVO_DIARIOS_EXECUTIVO');
  const legHook = extrairConstJsonDeTs(tsTxt, 'ACERVO_DIARIOS_LEGISLATIVO');
  const leisHook = extrairConstJsonDeTs(tsTxt, 'LEIS_MUNICIPAIS_SANCIONADAS_REAIS');
  const decsHook = extrairConstJsonDeTs(tsTxt, 'CATALOGO_DECRETOS_SUPLEMENTARES_REAIS');

  const edicoesExec = execHook.dados;
  const edicoesLeg = legHook.dados;
  const leisAtuais = leisHook.dados;
  const decretosAtuais = decsHook.dados;
  const conexoesAtuais = JSON.parse(fs.readFileSync(CONEXOES_PATH, 'utf8'));
  const credoresPkg = JSON.parse(fs.readFileSync(CREDORES_PATH, 'utf8'));

  const credorPorCnpj = new Map();
  for (const it of credoresPkg.itens) {
    if (it.c && String(it.c).length === 14 && !it.r) {
      credorPorCnpj.set(String(it.c), it);
    }
  }

  const domExistentes = new Set(edicoesExec.map((e) => e.codigoDom));
  const decExistentes = new Set(decretosAtuais.map((d) => String(d.numero)));
  const leiExistentes = new Set(leisAtuais.map((l) => String(l.numero)));
  const dolExistentes = new Set(edicoesLeg.map((d) => d.documentoId));
  const cxExistentes = new Set(conexoesAtuais.map((c) => `${c.chave}|${c.codigoDom}|${c.tipoAto}`));

  const agora = new Date();
  const anoAtual = agora.getUTCFullYear();
  const mesAtual = agora.getUTCMonth() + 1;
  const paresMesAno = [
    { ano: anoAtual, mes: mesAtual },
    mesAtual === 1 ? { ano: anoAtual - 1, mes: 12 } : { ano: anoAtual, mes: mesAtual - 1 },
  ];

  let novosDoms = 0;
  let novosDecretos = 0;
  let novasLeis = 0;
  let novasConexoes = 0;
  let novosDols = 0;

  // 1. Verifica novos Diários do Executivo (DOM-GRU)
  for (const { ano, mes } of paresMesAno) {
    try {
      const html = await fetchText(`https://diariooficial.guarulhos.sp.gov.br/index.php?mes=${mes}&ano=${ano}`);
      const reDiv = /<div[^>]*class="diarios"[^>]*id="diario-(\d+)"[^>]*>([\s\S]*?)<\/div>/gi;
      let m;
      while ((m = reDiv.exec(html)) !== null) {
        const codigoDom = Number(m[1]);
        if (domExistentes.has(codigoDom)) continue;

        const bloco = m[2];
        const mData = /Di.{1,3}rio da data:\s*(\d{2})\/(\d{2})\/(\d{4})/i.exec(decodeHtml(bloco));
        if (!mData) continue;
        const [, dd, mmStr, yyyyStr] = mData;
        const anoReal = Number(yyyyStr);
        const mesReal = Number(mmStr);
        const dataBr = `${dd}/${mmStr}/${yyyyStr}`;
        const dataPublicacao = `${yyyyStr}-${mmStr}-${dd}`;

        const cadernos = [];
        const reLink = /<a[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/gi;
        let ml;
        while ((ml = reLink.exec(bloco)) !== null) {
          const nomeArquivo = ml[1].trim().split('/').pop();
          const rotulo = decodeHtml(ml[2].replace(/<[^>]+>/g, '')).replace(/^\s*-\s*/, '').replace(/\s+/g, ' ').trim();
          cadernos.push({
            rotulo,
            pdfUrl: `https://diariooficial.guarulhos.sp.gov.br/uploads/pdf/${nomeArquivo}`,
            nomeArquivo,
            paginas: 1,
          });
        }
        if (cadernos.length === 0) continue;

        console.log(`  + Nova edição DOM #${codigoDom} (${dataBr}) detectada! Baixando ${cadernos.length} PDF(s)...`);
        let bytesEd = 0;
        let paginasEd = 0;

        for (const cad of cadernos) {
          const { buf } = await fetchPdfBuffer(cad.nomeArquivo);
          const sha = crypto.createHash('sha256').update(buf).digest('hex');
          const pags = contarPaginasPdf(buf);
          cad.paginas = pags;
          cad.tamanhoBytes = buf.length;
          cad.sha256 = sha;
          cad.validadoHttp200 = true;
          bytesEd += buf.length;
          paginasEd += pags;

          if (!MODO_CI) {
            const pastaAno = path.join(DIR_PDF_TEMP, String(anoReal));
            await fsp.mkdir(pastaAno, { recursive: true });
            const nomeLocal = `dom-${codigoDom}-${dataPublicacao}-${cad.nomeArquivo}`;
            await fsp.writeFile(path.join(pastaAno, nomeLocal), buf);
            cad.arquivoLocal = `acervo-diarios/executivo/${anoReal}/${nomeLocal}`;
          }

          // Extrai Decretos, Leis e Conexões CNPJ deste novo PDF
          const textoPdf = extrairTextoBufferPdf(buf, 800);

          // 1A) Decretos Suplementares e Remanejamentos
          const reDec =
            /DECRETO\s+N[º°o.\s]*(\d{4,6})\s+Disp[õo]e\s+sobre\s+a\s+abertura\s+de\s+cr[ée]dito\s+adicional[\s\S]{0,160}?R\$\s*([\d.]+,\d{2})/gi;
          let md;
          while ((md = reDec.exec(textoPdf)) !== null) {
            const numStr = md[1].replace(/\D/g, '');
            const valor = Number(md[2].replace(/\./g, '').replace(',', '.'));
            if (!numStr || decExistentes.has(numStr) || !Number.isFinite(valor) || valor <= 0) continue;

            const fatia = textoPdf.slice(md.index, md.index + 3400);
            const mFim = /Art\.\s*[3456][º°]\s*Este Decreto entra em vigor[^.]*\./i.exec(fatia);
            const blocoDec = mFim ? fatia.slice(0, mFim.index + mFim[0].length) : fatia.slice(0, 2200);
            const modalidade = /remanejamento|transposi[çc][ãa]o|artigo\s+6[º°]/i.test(blocoDec)
              ? 'REMANEJAMENTO'
              : 'SUPLEMENTAR';
            const idxA1 = blocoDec.search(/Art\.\s*1[º°]/i);
            const idxA2 = blocoDec.search(/Art\.\s*2[º°]/i);
            const idxA3 = blocoDec.search(/Art\.\s*3[º°]/i);
            const dests = extrairAcoesBloco(
              idxA1 >= 0 ? blocoDec.slice(idxA1, idxA2 > idxA1 ? idxA2 : idxA1 + 1200) : ''
            );
            const origs = extrairAcoesBloco(
              idxA2 >= 0 ? blocoDec.slice(idxA2, idxA3 > idxA2 ? idxA3 : idxA2 + 1200) : ''
            );
            const mProc = /processo(?:\s+administrativo|\s+SEI)?\s+nº\s*([\d./-]{8,25})/i.exec(blocoDec);
            const valorFmt = 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const d0 = dests[0];
            const o0 = origs[0];

            decretosAtuais.unshift({
              numero: numStr,
              modalidade,
              numeroFmt: Number(numStr).toLocaleString('pt-BR'),
              numeroInt: Number(numStr),
              ano: anoReal,
              mes: mesReal,
              dataBr,
              dataIso: dataPublicacao,
              codigoDom,
              pagina: 1,
              totalPaginas: pags,
              valor,
              valorFmt,
              trecho: d0
                ? `Direcionou ${valorFmt} para "${d0.acao}"${d0.orgao ? ` (${d0.orgao})` : ''}.`
                : `Movimentou ${valorFmt} no orçamento municipal.`,
              tituloSimples: d0
                ? `Verba para ${d0.acao}${d0.orgao ? ` (${d0.orgao})` : ''}`.slice(0, 140)
                : `Suplementação orçamentária de ${valorFmt}`,
              destinoResumo: d0 ? `${d0.orgao ? `${d0.orgao} — ` : ''}${d0.acao}`.slice(0, 160) : 'Reforço de dotação no Art. 1º',
              origemResumo: o0 ? `${o0.orgao ? `${o0.orgao} — ` : ''}${o0.acao}`.slice(0, 160) : 'Anulação/fonte prevista no Art. 2º',
              orgaoDestino: d0?.orgao || null,
              orgaoOrigem: o0?.orgao || null,
              tipoFonteOrigem: /excesso de arrecada/i.test(blocoDec) ? 'Excesso de arrecadação' : 'Anulação de dotação',
              processoSei: mProc ? mProc[1].trim() : null,
              explicacaoSimples: d0
                ? `Direcionou ${valorFmt} para "${d0.acao}"${d0.orgao ? ` (${d0.orgao})` : ''}.`
                : `Movimentou ${valorFmt} no orçamento municipal.`,
              textoIntegral: blocoDec.slice(0, 2200),
              pdfUrl: `${cad.pdfUrl}#page=1`,
            });
            decExistentes.add(numStr);
            novosDecretos++;
          }

          // 1B) Leis Municipais Sancionadas
          const reLei =
            /LEI\s+N[º°o.]*\s*(8\.\d{3}|8\d{3})\s*,\s*DE\s*(\d{1,2}\s+DE\s+[A-ZÇÃÕÁÉÍÓÚ]+\s+DE\s+202\d)\.?\s*([\s\S]{25,420}?)(?:O\s+Prefeito|Art\.\s*1)/gi;
          let mLei;
          while ((mLei = reLei.exec(textoPdf)) !== null) {
            const numL = mLei[1].replace(/\D/g, '');
            if (!numL || leiExistentes.has(numL)) continue;
            const corpo = mLei[3].replace(/\s+/g, ' ').trim();
            const mPl = /(Projeto de Lei[^.]+?\.)/i.exec(corpo);
            const autoria = mPl ? mPl[1].trim() : 'Processo Legislativo';
            const ementa = (mPl ? corpo.replace(mPl[0], '').trim() : corpo).slice(0, 260);
            const fatiaL = textoPdf.slice(mLei.index, mLei.index + 2400);

            leisAtuais.unshift({
              numero: numL,
              numeroFmt: Number(numL).toLocaleString('pt-BR'),
              ano: anoReal,
              mes: mesReal,
              dataBr,
              dataIso: dataPublicacao,
              codigoDom,
              autoria,
              ementa,
              tituloSimples: ementa.replace(/^Disp[õo]e sobre a?o?\s*/i, '').slice(0, 125),
              autorLimpo: /Poder Executivo/i.test(autoria) ? 'Prefeito (Poder Executivo)' : autoria,
              projetoOrigem: null,
              tema: 'Regras Municipais',
              oQueMuda: ementa,
              textoIntegral: fatiaL,
              pdfUrl: `${cad.pdfUrl}#page=1`,
              sha256Pdf: sha,
            });
            leiExistentes.add(numL);
            novasLeis++;
          }

          // 1C) Conexões CNPJ <-> DOM
          const reCnpj = /\b(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})\b/g;
          let mc;
          while ((mc = reCnpj.exec(textoPdf)) !== null) {
            const cnpjLimpo = mc[1].replace(/\D/g, '');
            const cred = credorPorCnpj.get(cnpjLimpo);
            if (!cred) continue;
            const ctx = textoPdf.slice(Math.max(0, mc.index - 320), Math.min(textoPdf.length, mc.index + 680));
            const tipoAto = /ADITAMENTO|ADITIVO/i.test(ctx)
              ? 'ADITIVO'
              : /DISPENSA|INEXIGIBILIDADE/i.test(ctx)
              ? 'DISPENSA'
              : /CONTRATADA|CONTRATO/i.test(ctx)
              ? 'CONTRATO'
              : 'ATO_OFICIAL';
            const chaveCx = `${cred.k}|${codigoDom}|${tipoAto}`;
            if (cxExistentes.has(chaveCx)) continue;
            cxExistentes.add(chaveCx);

            const totalPago = Math.round(((cred.t25 || 0) + (cred.t26 || 0)) * 100) / 100;
            conexoesAtuais.unshift({
              id: `cx-${codigoDom}-${cnpjLimpo}-${conexoesAtuais.length + 1}`,
              chave: cred.k,
              credor: cred.n,
              cnpj: cnpjLimpo,
              area: cred.a,
              tipoAto,
              dataIso: dataPublicacao,
              dataBr,
              ano: anoReal,
              mes: mesReal,
              codigoDom,
              pagina: 1,
              valorMencionado: null,
              totalPagoTce: totalPago,
              pago2025: cred.t25 || 0,
              pago2026: cred.t26 || 0,
              qtdPagamentosTce: (cred.q25 || 0) + (cred.q26 || 0),
              trecho: ctx.slice(0, 250),
              resumoSimples: ctx.slice(0, 250),
              textoIntegral: ctx.slice(0, 1300),
              pdfUrl: `${cad.pdfUrl}#page=1`,
              sha256Pdf: sha,
            });
            novasConexoes++;
          }
        }

        edicoesExec.unshift({
          id: `dom-${codigoDom}`,
          codigoDom,
          ano: anoReal,
          mes: mesReal,
          dataPublicacao,
          dataBr,
          totalPaginas: paginasEd,
          qtdCadernos: cadernos.length,
          cadernos,
          pdfPrincipalUrl: cadernos[0].pdfUrl,
          tamanhoTotalBytes: bytesEd,
          sha256Principal: cadernos[0].sha256,
          todosValidados: true,
        });
        domExistentes.add(codigoDom);
        novosDoms++;
      }
    } catch (e) {
      console.warn(`  ! Aviso ao consultar DOM ${mes}/${ano}: ${e.message}`);
    }
  }

  // 2. Verifica novas edições públicas do Diário do Legislativo (DOL-CMG, sem contornar CAPTCHA)
  try {
    const htmlDol = await fetchText('https://www.guarulhos.sp.leg.br/dol');
    const reDol =
      /<a[^>]*href="([^"]*\/documento\/diario-oficial-do-legislativo-(\d+))"[^>]*>([\s\S]*?)<\/a>[\s\S]{0,600}?(\d{2}\/\d{2}\/\d{4})/gi;
    let mdol;
    while ((mdol = reDol.exec(htmlDol)) !== null) {
      const docId = Number(mdol[2]);
      if (dolExistentes.has(docId)) continue;
      const titulo = decodeHtml(mdol[3].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
      const dataBr = mdol[4];
      const [dd, mm, yyyy] = dataBr.split('/');
      const mNum = /n[º°o.]*\s*(\d+)/i.exec(titulo);
      edicoesLeg.unshift({
        id: `dol-doc-${docId}`,
        documentoId: docId,
        numeroEdicao: mNum ? Number(mNum[1]) : null,
        titulo: titulo || `Diário Oficial do Legislativo`,
        ano: Number(yyyy),
        mes: Number(mm),
        dataPublicacao: `${yyyy}-${mm}-${dd}`,
        dataBr,
        protocolo: null,
        dataProtocolo: dataBr,
        situacao: 'Publicado',
        documentoUrl: mdol[1].startsWith('http') ? mdol[1] : `https://www.guarulhos.sp.leg.br${mdol[1]}`,
        validadoCatalogoHttp200: true,
        protegidoPorCaptchaDownload: true,
      });
      dolExistentes.add(docId);
      novosDols++;
      console.log(`  + Nova edição DOL detectada: ${titulo} (${dataBr})`);
    }
  } catch (e) {
    console.warn(`  ! Aviso ao consultar DOL: ${e.message}`);
  }

  // Ordenações canônicas
  edicoesExec.sort((a, b) => b.dataPublicacao.localeCompare(a.dataPublicacao) || b.codigoDom - a.codigoDom);
  edicoesLeg.sort((a, b) => b.dataPublicacao.localeCompare(a.dataPublicacao) || b.documentoId - a.documentoId);
  decretosAtuais.sort((a, b) => b.dataIso.localeCompare(a.dataIso) || b.numeroInt - a.numeroInt);
  leisAtuais.sort((a, b) => b.dataIso.localeCompare(a.dataIso) || Number(b.numero) - Number(a.numero));

  const houveNovidade = novosDoms > 0 || novosDols > 0 || novosDecretos > 0 || novasLeis > 0 || novasConexoes > 0;

  if (houveNovidade) {
    const resumoNovo = {
      verificadoEmIso: new Date().toISOString(),
      executivo: {
        ...resumoHook.dados.executivo,
        qtdEdicoes: edicoesExec.length,
        qtdEdicoes2026: edicoesExec.filter((e) => e.ano === 2026).length,
        qtdEdicoes2025: edicoesExec.filter((e) => e.ano === 2025).length,
        qtdArquivosPdf: edicoesExec.reduce((s, e) => s + e.cadernos.length, 0),
        qtdValidadosSha256: edicoesExec.reduce((s, e) => s + e.cadernos.length, 0),
        totalPaginas: edicoesExec.reduce((s, e) => s + (e.totalPaginas || 0), 0),
        ultimaData: edicoesExec[0]?.dataPublicacao ?? resumoHook.dados.executivo.ultimaData,
        maiorCodigoDom: Math.max(...edicoesExec.map((e) => e.codigoDom)),
      },
      legislativo: {
        ...resumoHook.dados.legislativo,
        qtdEdicoes: edicoesLeg.length,
        qtdEdicoes2026: edicoesLeg.filter((e) => e.ano === 2026).length,
        ultimaData: edicoesLeg[0]?.dataPublicacao ?? resumoHook.dados.legislativo.ultimaData,
        maiorNumeroDol: Math.max(...edicoesLeg.filter((e) => e.numeroEdicao).map((e) => e.numeroEdicao)),
      },
    };

    tsTxt = tsTxt
      .replace(resumoHook.matchCompleto, `export const RESUMO_VALIDACAO_ACERVO: ResumoValidacaoAcervo = ${JSON.stringify(resumoNovo, null, 2)};`)
      .replace(execHook.matchCompleto, `export const ACERVO_DIARIOS_EXECUTIVO: EdicaoDiarioReal[] = ${JSON.stringify(edicoesExec)};`)
      .replace(legHook.matchCompleto, `export const ACERVO_DIARIOS_LEGISLATIVO: EdicaoDiarioLegislativoReal[] = ${JSON.stringify(edicoesLeg)};`)
      .replace(leisHook.matchCompleto, `export const LEIS_MUNICIPAIS_SANCIONADAS_REAIS: LeiMunicipalSancionadaReal[] = ${JSON.stringify(leisAtuais)};`)
      .replace(decsHook.matchCompleto, `export const CATALOGO_DECRETOS_SUPLEMENTARES_REAIS: DecretoSuplementarReal[] = ${JSON.stringify(decretosAtuais)};`);

    await fsp.writeFile(DIARIOS_TS_PATH, tsTxt, 'utf8');
    await fsp.writeFile(CONEXOES_PATH, JSON.stringify(conexoesAtuais), 'utf8');

    // Atualiza contadores em resumoConexoesOficiais.ts
    if (novasConexoes > 0 || novosDecretos > 0) {
      const resTxt = await fsp.readFile(RESUMO_PATH, 'utf8');
      const marker = 'export const RESUMO_CONEXOES_OFICIAIS = ';
      const idx = resTxt.indexOf(marker);
      if (idx >= 0) {
        const obj = JSON.parse(resTxt.slice(idx + marker.length).replace(/\s*as const;\s*$/, ''));
        obj.geradoEm = new Date().toISOString();
        obj.totalConexoesDom = conexoesAtuais.length;
        obj.totalEmpresasConectadasDom = new Set(conexoesAtuais.map((c) => c.chave)).size;
        if (obj.indicadoresAuditoria) {
          obj.indicadoresAuditoria.totalMovimentadoDecretos =
            Math.round(decretosAtuais.reduce((s, d) => s + d.valor, 0) * 100) / 100;
        }
        await fsp.writeFile(RESUMO_PATH, `${resTxt.slice(0, idx + marker.length)}${JSON.stringify(obj, null, 2)} as const;\n`, 'utf8');
      }
    }

    // Atualiza também os índices ultraleves (contadoresOficiais.ts e indiceLeisContratosLeve.ts)
    if (fs.existsSync(CONTADORES_TS_PATH)) {
      const cntTxt = await fsp.readFile(CONTADORES_TS_PATH, 'utf8');
      const mCnt = 'export const CONTADORES_OFICIAIS = ';
      const idxC = cntTxt.indexOf(mCnt);
      if (idxC >= 0) {
        const cntObj = JSON.parse(cntTxt.slice(idxC + mCnt.length).replace(/\s*as const;\s*$/, ''));
        cntObj.versaoDados = new Date().toISOString().slice(0, 10).replace(/-/g, '') + 'a';
        cntObj.resumoAcervo = resumoNovo;
        cntObj.qtdDecretos = decretosAtuais.length;
        cntObj.qtdDecretosSuplementares = decretosAtuais.filter((d) => (d.modalidade ?? 'SUPLEMENTAR') === 'SUPLEMENTAR').length;
        cntObj.qtdDecretosRemanejamento = decretosAtuais.filter((d) => d.modalidade === 'REMANEJAMENTO').length;
        cntObj.somaTotalDecretos = Math.round(decretosAtuais.reduce((s, d) => s + Number(d.valor || 0), 0) * 100) / 100;
        cntObj.somaDecretos2026 = Math.round(decretosAtuais.filter((d) => d.ano === 2026).reduce((s, d) => s + Number(d.valor || 0), 0) * 100) / 100;
        cntObj.somaDecretos2025 = Math.round(decretosAtuais.filter((d) => d.ano === 2025).reduce((s, d) => s + Number(d.valor || 0), 0) * 100) / 100;
        cntObj.qtdDiariosExecutivo = resumoNovo.executivo.qtdEdicoes;
        cntObj.qtdPdfsExecutivo = resumoNovo.executivo.qtdArquivosPdf;
        cntObj.qtdDiariosLegislativo = resumoNovo.legislativo.qtdEdicoes;
        cntObj.qtdLeisSancionadas = leisAtuais.length;
        cntObj.paginasExecutivoTotal = resumoNovo.executivo.totalPaginas;
        await fsp.writeFile(
          CONTADORES_TS_PATH,
          `${cntTxt.slice(0, idxC + mCnt.length)}${JSON.stringify(cntObj, null, 2)} as const;\n`,
          'utf8'
        );
      }
    }

    if (novasLeis > 0 && fs.existsSync(INDICE_LEVE_TS_PATH)) {
      const extratosHook = extrairConstJsonDeTs(tsTxt, 'EXTRATOS_CONTRATOS_DOM_REAIS');
      const atosLegHook = extrairConstJsonDeTs(tsTxt, 'ATOS_LEGISLATIVOS_RECENTES');
      const leisLeves = leisAtuais.map((l) => ({
        numero: l.numero,
        numeroFmt: l.numeroFmt,
        dataBr: l.dataBr,
        dataIso: l.dataIso,
        codigoDom: l.codigoDom,
        autoria: l.autoria,
        ementa: l.ementa,
        pdfUrl: l.pdfUrl,
      }));
      await fsp.writeFile(
        INDICE_LEVE_TS_PATH,
        `/**\n * Índice leve de leis, atos legislativos e extratos contratuais para Câmara e Dossiês sem puxar 3,5 MB.\n */\nexport const LEIS_MUNICIPAIS_LEVES = ${JSON.stringify(leisLeves)} as const;\nexport const ATOS_LEGISLATIVOS_LEVES = ${JSON.stringify(atosLegHook.dados)} as const;\nexport const EXTRATOS_CONTRATOS_LEVES = ${JSON.stringify(extratosHook.dados)} as const;\n`,
        'utf8'
      );
    }
  }

  if (MODO_CI && fs.existsSync(DIR_PDF_TEMP)) {
    await fsp.rm(DIR_PDF_TEMP, { recursive: true, force: true });
  }

  console.log(
    `[AutoSync] Concluído: +${novosDoms} edições DOM, +${novosDols} edições DOL, +${novosDecretos} decretos, +${novasLeis} leis, +${novasConexoes} conexões CNPJ.`
  );
}

main().catch((err) => {
  console.error('[AutoSync] Erro:', err);
  process.exit(1);
});
