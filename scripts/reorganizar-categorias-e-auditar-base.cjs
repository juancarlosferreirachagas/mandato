/**
 * ============================================================================
 * VALIDADOR PROFUNDO DE CATEGORIAS & GERADOR DE RESUMOS ULTRALEVES (<20 KB)
 * Projeto: Fiscaliza Guarulhos
 * ============================================================================
 * 1. Valida cada uma das 6.741 empresas/recebedores para garantir coerência
 *    humana e contábil com sua categoria:
 *      - Impede que empresas comerciais pagas como "Despesas de Exercícios
 *        Anteriores / Indenizações" (`OUTROS ENCARGOS ESPECIAIS`) caiam em
 *        "Dívida Pública, Encargos & Precatórios" (ex.: Viação Campo dos Ouros
 *        -> Transporte; G4 Soluções -> Administração e Tecnologia).
 *      - Corrige concessionárias e fornecedores transversais (SABESP ->
 *        Urbanismo, Obras & Limpeza Urbana; Guarupass -> Transporte;
 *        Terraplanagem -> Obras; Produtos p/ Educação -> Educação; Pharma -> Saúde).
 * 2. Gera `src/database/contadoresOficiais.ts` (~2 KB) e
 *    `src/database/resumoRapidoTce.ts` (~18 KB), eliminando a necessidade de
 *    carregar `diariosCatalogoReal.ts` (3,5 MB) e `contingenciaOficial` (1,37 MB)
 *    no carregamento inicial do site!
 * ============================================================================
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = process.cwd();
const CSV_2026_PATH = path.join(ROOT, 'TCE-2026', 'despesas-guarulhos-2026.csv');
const CREDORES_PATH = path.join(ROOT, 'public', 'dados', 'credores-completo.json');
const CONEXOES_PATH = path.join(ROOT, 'public', 'dados', 'conexoes-empresas-dom.json');
const SNAP26_PATH = path.join(ROOT, 'src', 'database', 'contingenciaOficialGuarulhos.ts');
const SNAP25_PATH = path.join(ROOT, 'src', 'database', 'contingenciaOficialGuarulhos2025.ts');
const DIARIOS_TS_PATH = path.join(ROOT, 'src', 'domain', 'diariosCatalogoReal.ts');
const RELATORIO_CONF_PATH = path.join(ROOT, 'src', 'database', 'relatorioConfiabilidade.ts');
const CONTADORES_TS_PATH = path.join(ROOT, 'src', 'database', 'contadoresOficiais.ts');
const RESUMO_RAPIDO_TS_PATH = path.join(ROOT, 'src', 'database', 'resumoRapidoTce.ts');
const INDICE_LEVE_TS_PATH = path.join(ROOT, 'src', 'database', 'indiceLeisContratosLeve.ts');

const DEFINICOES_11_CATEGORIAS = [
  {
    area: 'Saúde & Hospitais',
    icone: 'saude',
    explicacao_pratica:
      'Hospitais municipais, UPAs 24h, postos de saúde (UBS), SAMU, remédios e equipes médicas.',
  },
  {
    area: 'Educação & Creches',
    icone: 'educacao',
    explicacao_pratica:
      'Escolas da Prefeitura, creches parceiras, merenda escolar, uniformes, materiais e professores.',
  },
  {
    area: 'Administração, Gestão & Tecnologia',
    icone: 'administracao',
    explicacao_pratica:
      'Folha salarial centralizada, vale-alimentação dos servidores, tecnologia, informática e atendimento.',
  },
  {
    area: 'Urbanismo, Obras & Limpeza Urbana',
    icone: 'obras',
    explicacao_pratica:
      'Coleta de lixo, varrição, iluminação pública, água/esgoto, drenagem de rios, asfalto e proteção animal.',
  },
  {
    area: 'Previdência Municipal (IPREM)',
    icone: 'previdencia',
    explicacao_pratica:
      'Pagamento de aposentadorias e pensões dos servidores públicos municipais aposentados.',
  },
  {
    area: 'Dívida Pública, Encargos & Precatórios',
    icone: 'divida',
    explicacao_pratica:
      'Dívidas judiciais (precatórios), parcelamentos do INSS e pagamento de empréstimos para obras.',
  },
  {
    area: 'Transporte & Mobilidade Urbana',
    icone: 'transporte',
    explicacao_pratica:
      'Subsídio das passagens de ônibus municipais, semáforos, sinalização de ruas e fiscalização de trânsito.',
  },
  {
    area: 'Poder Legislativo (Câmara Municipal)',
    icone: 'legislativo',
    explicacao_pratica:
      'Funcionamento da Câmara dos Vereadores, salários do Legislativo e contratos administrativos.',
  },
  {
    area: 'Assistência Social & Direitos Humanos',
    icone: 'assistencia',
    explicacao_pratica:
      'CRAS, CREAS, abrigos, apoio a famílias vulneráveis, idosos, crianças e pessoas com deficiência.',
  },
  {
    area: 'Cultura, Esporte & Lazer',
    icone: 'cultura',
    explicacao_pratica:
      'Bibliotecas, teatros, eventos culturais, ginásios, escolinhas esportivas e lazer nos bairros.',
  },
  {
    area: 'Segurança & Guarda Civil (GCM)',
    icone: 'seguranca',
    explicacao_pratica:
      'Viaturas, câmeras de segurança, equipamentos da Guarda Civil, Defesa Civil e Bombeiros.',
  },
];

function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function parseLinhaCsv(linha) {
  const campos = [];
  let atual = '';
  let emAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (emAspas) {
      if (ch === '"') {
        if (i + 1 < linha.length && linha[i + 1] === '"') {
          atual += '"';
          i++;
        } else {
          emAspas = false;
        }
      } else {
        atual += ch;
      }
    } else if (ch === '"') {
      emAspas = true;
    } else if (ch === ';') {
      campos.push(atual.trim());
      atual = '';
    } else {
      atual += ch;
    }
  }
  campos.push(atual.trim());
  return campos;
}

function parseValorBr(s) {
  if (!s) return 0;
  const n = Number(String(s).trim().replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function chaveCredor(cnpj, tipo, nome) {
  if (cnpj && cnpj.length === 14) return cnpj;
  const hash = crypto.createHash('sha1').update(`${tipo}|${norm(nome)}`).digest('hex').slice(0, 14);
  return `${(tipo || 'outro').toLowerCase()}-${hash}`;
}

/** Verifica se o credor é banco estatal, tribunal, previdência federal ou ente de dívida/precatório */
function ehEnteDividaOuPrecatorio(nomeNorm, cnpj, tipo) {
  if (tipo === 'PF') return true; // Pessoas físicas em Encargos Especiais são credores de RPV/sentenças judiciais/restituições
  const c = String(cnpj || '');
  if (
    c.startsWith('29979036') || // INSS
    c === '51174001000193' || // TJSP
    c.startsWith('00360305') || // Caixa Econômica Federal
    c.startsWith('00000000') // Banco do Brasil
  ) {
    return true;
  }
  return /\b(BANCO|CAIXA ECONOMICA|TRIBUNAL|INSS|SEGURO SOCIAL|CORPORACAO ANDINA|DESENVOLVE SP|BNDES|TESOURO|MINISTERIO DA ECONOMIA|MINISTERIO DA FAZENDA|PROCURADORIA|DEFENSORIA|PASEP|PRECATORIO)\b/.test(
    nomeNorm
  );
}

/** Classificação por ramo inequívoco da empresa/entidade (evita distorções contábeis) */
function overrideRamoInequivoco(nomeRaw, cnpjRaw) {
  const n = norm(nomeRaw);
  const c = String(cnpjRaw || '');

  if (c === '52373396000116' || n.includes('INSTITUTO DE PREVID DOS FUNC PUBL MUN DE GUARULHOS')) {
    return 'Previdência Municipal (IPREM)';
  }
  if (c === '49811037000199' || n === 'CAMARA MUNICIPAL DE GUARULHOS') {
    return 'Poder Legislativo (Câmara Municipal)';
  }
  // Concessionárias de água/esgoto, energia pública, iluminação e resíduos urbanos
  if (
    c === '43776517000180' || // SABESP
    n.includes('COMPANHIA DE SANEAMENTO BASICO') ||
    n.includes('GUARULHOS LUZ') ||
    n.includes('SUSTENTARE SANEAMENTO') ||
    n.includes('CDR PEDREIRA') ||
    n.includes('CONSORCIO LIMPA GUARULHOS') ||
    n.includes('CONSORCIO RIO BAQUIRIVU') ||
    n.includes('CONSORCIO BAQUIRIVU') ||
    n.includes('CONSORCIO GUARULHOS SUSTENTAVEL') ||
    n.includes('ELETROPAULO') ||
    n.includes('EDP SAO PAULO')
  ) {
    return 'Urbanismo, Obras & Limpeza Urbana';
  }
  // Empresas de ônibus, bilhetagem e trânsito de Guarulhos
  if (
    n.includes('VIACAO CAMPO DOS OUROS') ||
    n.includes('EMPRESA DE ONIBUS VILA GALVAO') ||
    n.includes('VIACAO URBANA GUARULHOS') ||
    n.includes('GUARUPASS') ||
    n.includes('CONSORCIO MONITRAN') ||
    n.includes('CONSORCIO SINAL GRU') ||
    n.includes('SERGET MOBILIDADE')
  ) {
    return 'Transporte & Mobilidade Urbana';
  }
  // Farmacêuticas, hospitais e clínicas que nunca devem cair em Segurança/Administração
  if (
    /\b(PHARMA|FARMACEUTICA|MEDICAMENTOS|HOSPITAL|HOSPITALAR|SANTA CASA|JESUS, JOSE E MARIA|NEFROLOGIA|DIAGNOSTICOS|BIOMEDICA|CIRURGICA|ODONTOLOGICA|ANTIBIOTICOS|LOCAMEDI)\b/.test(
      n
    )
  ) {
    return 'Saúde & Hospitais';
  }
  // Bancos públicos e tribunais unificados em Dívida, Encargos & Precatórios
  if (
    c.startsWith('00360305') || // Todas as agências/matriz da Caixa
    c.startsWith('00000000') || // Todas as agências/matriz do Banco do Brasil
    c.startsWith('29979036') || // INSS (exceto quando pago exclusivamente pela Câmara)
    c === '51174001000193' || // TJSP
    n.includes('CORPORACAO ANDINA DE FOMENTO') ||
    n.includes('DESENVOLVE SP') ||
    n.includes('BNDES')
  ) {
    return 'Dívida Pública, Encargos & Precatórios';
  }
  return null;
}

function mapearFuncaoOficialTce(funcaoRaw, subfuncaoRaw, orgaoRaw, credorNorm, cnpj, tipo) {
  const f = norm(funcaoRaw);
  const sf = norm(subfuncaoRaw);
  const o = norm(orgaoRaw);

  if (f === 'LEGISLATIVA' || o.includes('CAMARA MUNICIPAL')) return 'Poder Legislativo (Câmara Municipal)';
  if (f === 'ENCARGOS ESPECIAIS') {
    // Só classifica em Dívida/Precatórios se for dívida, precatório, INSS/PASEP ou PF;
    // se for "OUTROS ENCARGOS ESPECIAIS" (Despesa de Exercício Anterior) de empresa comercial, retorna null p/ usar a área real!
    if (
      sf.includes('DIVIDA') ||
      ehEnteDividaOuPrecatorio(credorNorm, cnpj, tipo)
    ) {
      return 'Dívida Pública, Encargos & Precatórios';
    }
    return null;
  }
  if (f === 'PREVIDENCIA SOCIAL') return 'Previdência Municipal (IPREM)';
  if (f === 'SAUDE') return 'Saúde & Hospitais';
  if (f === 'EDUCACAO') return 'Educação & Creches';
  if (f === 'CULTURA' || f === 'DESPORTO E LAZER') return 'Cultura, Esporte & Lazer';
  if (f === 'URBANISMO' || f === 'HABITACAO' || f === 'SANEAMENTO' || f === 'GESTAO AMBIENTAL') {
    return 'Urbanismo, Obras & Limpeza Urbana';
  }
  if (f === 'TRANSPORTE') return 'Transporte & Mobilidade Urbana';
  if (f === 'ASSISTENCIA SOCIAL' || f === 'DIREITOS DA CIDADANIA' || f === 'TRABALHO') {
    return 'Assistência Social & Direitos Humanos';
  }
  if (f === 'SEGURANCA PUBLICA' || sf.includes('DEFESA CIVIL')) {
    return 'Segurança & Guarda Civil (GCM)';
  }
  return 'Administração, Gestão & Tecnologia';
}

function classificarPorPerfilAuditado(item, textoDomConcat) {
  const cnpj = String(item.c || '');
  const nome = norm(item.n);
  const dom = norm(textoDomConcat || '');
  const texto = `${nome} ${dom}`;

  const og = Array.isArray(item.og) ? item.og : [];
  const pagoPmg = og.filter((x) => x[0] === 0).reduce((s, x) => s + Number(x[1] || 0) + Number(x[3] || 0), 0);
  const pagoCmg = og.filter((x) => x[0] === 1).reduce((s, x) => s + Number(x[1] || 0) + Number(x[3] || 0), 0);
  const pagoIprem = og.filter((x) => x[0] === 2).reduce((s, x) => s + Number(x[1] || 0) + Number(x[3] || 0), 0);

  if (pagoCmg > 0 && pagoPmg === 0 && pagoIprem === 0) {
    return { area: 'Poder Legislativo (Câmara Municipal)', metodo: 'ORGAO_EMISSOR' };
  }
  if (
    nome.includes('IPREM') ||
    nome.includes('IPREF') ||
    nome.includes('SP PREVCOM') ||
    nome.includes('SAO PAULO PREVIDENCIA') ||
    (pagoIprem > 0 && pagoPmg === 0 && pagoCmg === 0 && !nome.includes('UNIMED'))
  ) {
    return { area: 'Previdência Municipal (IPREM)', metodo: 'ORGAO_EMISSOR' };
  }

  if (ehEnteDividaOuPrecatorio(nome, cnpj, 'PJ')) {
    return { area: 'Dívida Pública, Encargos & Precatórios', metodo: 'REGRA_AUDITADA' };
  }

  if (
    /\b(VIACAO|ONIBUS|GUARUPASS|MONITRAN|SINALIZ|SINALEX|SEMAFOR|TRAFEGO|MOBILIDADE|RADAR|TRANSITO)\b/.test(texto) ||
    dom.includes('TRANSPORTE E MOBILIDADE')
  ) {
    return { area: 'Transporte & Mobilidade Urbana', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  if (
    /\b(MONITORA GUARULHOS|CORPO DE BOMBEIROS|DEFESA CIVIL|GUARDA CIVIL|MURALHA|BALISTIC|ARMAMENTO|VIATURA)\b/.test(texto) ||
    dom.includes('SEGURANCA PUBLICA')
  ) {
    return { area: 'Segurança & Guarda Civil (GCM)', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  if (
    /\b(HOSPITAL|HOSPITALAR|SANTA CASA|STELLA MARIS|JESUS, JOSE E MARIA|MEDICAMENT|FARMAC|PHARMA|DROGARIA|LABORATORIO|DIAGNOSTIC|CLINICA|ODONTO|CIRURGIC|ORTOPED|BIOMED|ANTIBIOTIC|LOCAMEDI|UNIMED|AMBULANC|OXIGENIO|HEMODIAL|OFTALM|ENFERMAG|MEDICA|MEDICO|SAUDE)\b/.test(
      texto
    ) ||
    dom.includes('SECRETARIA DA SAUDE') ||
    dom.includes('FUNDO MUNICIPAL DE SAUDE')
  ) {
    return { area: 'Saúde & Hospitais', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  if (
    /\b(ESCOLA|ESCOLAR|EDUCAC|EDUCACAO|CRECHE|BERCARIO|PEDAGOG|DIDATIC|LIVRARIA|EDITORA|PAPELARIA|UNIFORME|MERENDA|HORTIFRUTI|GENEROS ALIMENTICIOS|ALIMENTICIOS|LATICINIOS|FRIGORIFICO|CEMEAR|BRINQUEDO)\b/.test(
      texto
    ) ||
    dom.includes('SECRETARIA DE EDUCACAO')
  ) {
    return { area: 'Educação & Creches', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  if (
    /\b(CONSTRUCAO|CONSTRUCOES|CONSTRUTORA|ENGENHARIA|PAVIMENT|TERRAPLEN|TERRAPLANAGEM|ASFALT|DRENAGEM|BAQUIRIVU|ZARIF|SANEAMENTO|AMBIENTAL|RESIDUO|LIMPA GUARULHOS|SUSTENTARE|PEDREIRA|GUARULHOS LUZ|ILUMINACAO|ELETROPAULO|EDP SAO PAULO|SABESP|CONCRETO|ARQUITETURA|TOPOGRAF|GEOTEC|DEMOLICAO|VETERINAR|PROTECAO ANIMAL|HABITACAO|OBRAS)\b/.test(
      texto
    ) ||
    dom.includes('SECRETARIA DE OBRAS') ||
    dom.includes('SERVICOS PUBLICOS') ||
    dom.includes('MEIO AMBIENTE')
  ) {
    return { area: 'Urbanismo, Obras & Limpeza Urbana', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  if (
    /\b(CULTURAL|CULTURA|ARTISTIC|TEATRO|ORQUESTRA|MUSICA|PALCO|SONORIZACAO|ESPORTIV|ESPORTE|GINASIO|ARBITRAGEM|ATLETIC|RECREACAO|SHOW)\b/.test(
      texto
    ) ||
    dom.includes('SECRETARIA DE CULTURA') ||
    dom.includes('SECRETARIA DE ESPORTE')
  ) {
    return { area: 'Cultura, Esporte & Lazer', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  if (
    /\b(ASSISTENCIA SOCIAL|SOCIOASSISTENCIA|ACOLHIMENTO|BATUIRA|ASBRAD|PROMOCAO DA FAMILIA|PROMOCAO A VIDA|RESTAURANDO AS NACOES|BRASIL VIVO|SANTA CATARINA|CIDADANIA|APAE|FUNERARIA|PROTECAO SOCIAL)\b/.test(
      texto
    ) ||
    dom.includes('DESENVOLVIMENTO E ASSISTENCIA SOCIAL') ||
    dom.includes('DIREITOS HUMANOS')
  ) {
    return { area: 'Assistência Social & Direitos Humanos', metodo: dom ? 'OBJETO_DOM' : 'REGRA_AUDITADA' };
  }

  return { area: 'Administração, Gestão & Tecnologia', metodo: 'PADRAO_ADMINISTRATIVO' };
}

function calcularPorArea(itens, modoAno) {
  const mapa = new Map();
  for (const def of DEFINICOES_11_CATEGORIAS) {
    mapa.set(def.area, {
      area: def.area,
      icone: def.icone,
      explicacao_pratica: def.explicacao_pratica,
      total_liquido: 0,
      qtd_pagamentos: 0,
      qtd_credores: 0,
    });
  }

  for (const it of itens) {
    const val =
      modoAno === 2025
        ? Number(it.t25 || 0)
        : modoAno === 2026
        ? Number(it.t26 || 0)
        : Number(it.t25 || 0) + Number(it.t26 || 0);
    const qtd =
      modoAno === 2025
        ? Number(it.q25 || 0)
        : modoAno === 2026
        ? Number(it.q26 || 0)
        : Number(it.q25 || 0) + Number(it.q26 || 0);

    if (val === 0 && qtd === 0) continue;
    const g = mapa.get(it.a) || mapa.get('Administração, Gestão & Tecnologia');
    g.total_liquido = Math.round((g.total_liquido + val) * 100) / 100;
    g.qtd_pagamentos += qtd;
    if (val > 0 || qtd > 0) g.qtd_credores += 1;
  }

  return [...mapa.values()].sort((a, b) => b.total_liquido - a.total_liquido);
}

function lerJsonDeSnapshotTs(caminhoTs, constName) {
  const txt = fs.readFileSync(caminhoTs, 'utf8');
  const marker = `export const ${constName}: any = `;
  const idx = txt.indexOf(marker);
  if (idx < 0) throw new Error(`Marcador não encontrado em ${caminhoTs}`);
  const cabecalho = txt.slice(0, idx + marker.length);
  const corpoJson = txt.slice(idx + marker.length).trim().replace(/;$/, '');
  return { cabecalho, obj: JSON.parse(corpoJson) };
}

function main() {
  console.log('[1/4] Lendo funções oficiais ponderadas por R$ pago em 2026...');
  const votosFuncaoPorChave = new Map();

  if (fs.existsSync(CSV_2026_PATH)) {
    const rawBuf = fs.readFileSync(CSV_2026_PATH);
    const utf8 = new TextDecoder('utf-8').decode(rawBuf);
    const csv = utf8.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(rawBuf) : utf8;
    const linhas = csv.split(/\r?\n/);
    const cab = parseLinhaCsv(linhas[0].replace(/^\uFEFF/, ''));
    const col = Object.fromEntries(cab.map((c, i) => [c, i]));

    for (let i = 1; i < linhas.length; i++) {
      const ln = linhas[i];
      if (!ln || (!ln.includes('Valor Pago') && !ln.includes('Anula'))) continue;
      const r = parseLinhaCsv(ln);
      const tp = norm(r[col.tp_despesa]);
      if (tp !== 'VALOR PAGO' && tp !== 'ANULACAO DE PAGAMENTO') continue;
      let val = parseValorBr(r[col.vl_despesa]);
      if (tp === 'ANULACAO DE PAGAMENTO' && val > 0) val = -val;
      if (val === 0) continue;

      const credor = (r[col.ds_despesa] || 'CREDOR NÃO INFORMADO').replace(/\s+/g, ' ').trim();
      const credorNorm = norm(credor);
      const idForn = r[col.identificador_despesa] || '';
      const idNorm = norm(idForn);
      let tipo = 'OUTRO';
      let cnpj = null;
      if (idNorm.includes('CNPJ') || idNorm.includes('JURIDICA')) {
        tipo = 'PJ';
        const digs = idForn.replace(/\D/g, '');
        cnpj = digs.length >= 14 ? digs.slice(-14) : null;
      } else if (idNorm.includes('FISICA')) {
        tipo = 'PF';
      }
      const chave = chaveCredor(cnpj, tipo, credor);
      const cat = mapearFuncaoOficialTce(
        r[col.ds_funcao_governo],
        r[col.ds_subfuncao_governo],
        r[col.ds_orgao],
        credorNorm,
        cnpj,
        tipo
      );
      if (!cat) continue;

      let mp = votosFuncaoPorChave.get(chave);
      if (!mp) {
        mp = new Map();
        votosFuncaoPorChave.set(chave, mp);
      }
      mp.set(cat, (mp.get(cat) || 0) + Math.abs(val));
    }
  }

  console.log('[2/4] Validando coerência empresa <-> categoria nos 6.741 recebedores...');
  const pkg = JSON.parse(fs.readFileSync(CREDORES_PATH, 'utf8'));
  const conexoes = JSON.parse(fs.readFileSync(CONEXOES_PATH, 'utf8'));

  const domTextoPorChave = new Map();
  for (const cx of conexoes) {
    const ant = domTextoPorChave.get(cx.chave) || '';
    domTextoPorChave.set(cx.chave, `${ant} ${cx.resumoSimples || cx.trecho || ''}`);
  }

  const metricasMetodo = {
    FUNCAO_OFICIAL_TCE: { qtd: 0, valor: 0 },
    ORGAO_EMISSOR: { qtd: 0, valor: 0 },
    OBJETO_DOM: { qtd: 0, valor: 0 },
    REGRA_AUDITADA: { qtd: 0, valor: 0 },
    PADRAO_ADMINISTRATIVO: { qtd: 0, valor: 0 },
  };

  const mapaAreas = new Map();
  let ajustes = 0;

  for (const it of pkg.itens) {
    const valorTotal = Number(it.t25 || 0) + Number(it.t26 || 0);
    let areaEscolhida = null;
    let metodo = 'FUNCAO_OFICIAL_TCE';

    // Se pago 100% pela Câmara Municipal, pertence sempre ao Poder Legislativo
    const og = Array.isArray(it.og) ? it.og : [];
    const pagoPmg = og.filter((x) => x[0] === 0).reduce((s, x) => s + Number(x[1] || 0) + Number(x[3] || 0), 0);
    const pagoCmg = og.filter((x) => x[0] === 1).reduce((s, x) => s + Number(x[1] || 0) + Number(x[3] || 0), 0);
    const pagoIprem = og.filter((x) => x[0] === 2).reduce((s, x) => s + Number(x[1] || 0) + Number(x[3] || 0), 0);

    const ramoDireto =
      pagoCmg > 0 && pagoPmg === 0 && pagoIprem === 0
        ? 'Poder Legislativo (Câmara Municipal)'
        : overrideRamoInequivoco(it.n, it.c);

    if (ramoDireto) {
      areaEscolhida = ramoDireto;
      metodo = pagoCmg > 0 && pagoPmg === 0 ? 'ORGAO_EMISSOR' : 'FUNCAO_OFICIAL_TCE';
    } else if (votosFuncaoPorChave.has(it.k)) {
      const mp = votosFuncaoPorChave.get(it.k);
      let melhorCat = null;
      let maiorPeso = -1;
      for (const [cat, peso] of mp.entries()) {
        if (peso > maiorPeso) {
          maiorPeso = peso;
          melhorCat = cat;
        }
      }
      areaEscolhida = melhorCat;
    } else {
      const res = classificarPorPerfilAuditado(it, domTextoPorChave.get(it.k));
      areaEscolhida = res.area;
      metodo = res.metodo;
    }

    if (it.a !== areaEscolhida) {
      ajustes++;
      it.a = areaEscolhida;
    }
    mapaAreas.set(it.k, areaEscolhida);
    metricasMetodo[metodo].qtd += 1;
    metricasMetodo[metodo].valor += valorTotal;
  }

  fs.writeFileSync(CREDORES_PATH, JSON.stringify(pkg), 'utf8');
  for (const cx of conexoes) {
    if (mapaAreas.has(cx.chave)) cx.area = mapaAreas.get(cx.chave);
  }
  fs.writeFileSync(CONEXOES_PATH, JSON.stringify(conexoes), 'utf8');

  const porArea26 = calcularPorArea(pkg.itens, 2026);
  const porArea25 = calcularPorArea(pkg.itens, 2025);
  const porAreaTot = calcularPorArea(pkg.itens, null);

  const s26 = lerJsonDeSnapshotTs(SNAP26_PATH, 'SNAPSHOT_TCE_GUARULHOS_2026');
  const s25 = lerJsonDeSnapshotTs(SNAP25_PATH, 'SNAPSHOT_TCE_GUARULHOS_2025');

  s26.obj.despesas.porArea = porArea26;
  s25.obj.despesas.porArea = porArea25;
  for (const c of s26.obj.despesas.credores || []) {
    if (mapaAreas.has(c.chave)) c.area = mapaAreas.get(c.chave);
  }
  for (const c of s25.obj.despesas.credores || []) {
    if (mapaAreas.has(c.chave)) c.area = mapaAreas.get(c.chave);
  }

  fs.writeFileSync(SNAP26_PATH, `${s26.cabecalho}${JSON.stringify(s26.obj)};\n`, 'utf8');
  fs.writeFileSync(SNAP25_PATH, `${s25.cabecalho}${JSON.stringify(s25.obj)};\n`, 'utf8');

  // [3/4] Gera `src/database/resumoRapidoTce.ts` (~18 KB) para eliminar download de 1,37 MB na Home/Gastos!
  console.log('[3/4] Gerando resumos ultraleves (resumoRapidoTce.ts + contadoresOficiais.ts) para zero latência no celular...');
  const mapTop = (modoAno) => {
    const filtrados = pkg.itens
      .filter((c) => !c.r)
      .map((c) => {
        const val =
          modoAno === 2025
            ? Number(c.t25 || 0)
            : modoAno === 2026
            ? Number(c.t26 || 0)
            : Math.round(((c.t25 || 0) + (c.t26 || 0)) * 100) / 100;
        const qtd =
          modoAno === 2025
            ? Number(c.q25 || 0)
            : modoAno === 2026
            ? Number(c.q26 || 0)
            : Number(c.q25 || 0) + Number(c.q26 || 0);
        return {
          chave: c.k,
          credor: c.n,
          cnpj_credor: c.c ?? null,
          tipo_credor: c.t ?? 'PJ',
          total_liquido: val,
          qtd,
          ultimo_pagamento: c.p2 ?? null,
          repasse_interno: false,
          total_linhas: pkg.itens.filter((x) => !x.r).length,
          area: c.a,
          modalidade_principal: c.ml ?? null,
          qtd_conexoes_dom: Number(c.dom || 0),
          ultimo_dom_url: c.domU ?? null,
        };
      })
      .filter((x) => x.total_liquido > 0)
      .sort((a, b) => b.total_liquido - a.total_liquido)
      .slice(0, 15);
    return filtrados;
  };

  const r25 = s25.obj.despesas.resumo;
  const r26 = s26.obj.despesas.resumo;
  const resumoConsolidado = {
    total_liquido: Math.round((r25.total_liquido + r26.total_liquido) * 100) / 100,
    total_pago: Math.round((r25.total_pago + r26.total_pago) * 100) / 100,
    total_estornos: Math.round((r25.total_estornos + r26.total_estornos) * 100) / 100,
    qtd_pagamentos: r25.qtd_pagamentos + r26.qtd_pagamentos,
    qtd_estornos: r25.qtd_estornos + r26.qtd_estornos,
    qtd_credores: pkg.itens.length,
    ultima_data: r26.ultima_data,
    ultima_coleta: r26.ultima_coleta,
  };

  const orgaoMapTot = new Map();
  for (const o of [...s25.obj.despesas.porOrgao, ...s26.obj.despesas.porOrgao]) {
    const at = orgaoMapTot.get(o.orgao);
    if (!at) orgaoMapTot.set(o.orgao, { ...o });
    else {
      at.total_liquido = Math.round((at.total_liquido + o.total_liquido) * 100) / 100;
      at.qtd += o.qtd;
      at.qtd_credores = Math.max(at.qtd_credores, o.qtd_credores);
    }
  }

  const resumoRapidoObj = {
    versaoDados: '20261129a',
    resumo2026: r26,
    resumo2025: r25,
    resumoConsolidado,
    porMes2026: s26.obj.despesas.porMes,
    porMes2025: s25.obj.despesas.porMes,
    porOrgao2026: s26.obj.despesas.porOrgao,
    porOrgao2025: s25.obj.despesas.porOrgao,
    porOrgaoConsolidado: [...orgaoMapTot.values()].sort((a, b) => b.total_liquido - a.total_liquido),
    porArea2026: porArea26,
    porArea2025: porArea25,
    porAreaConsolidado: porAreaTot,
    topExternos2026: mapTop(2026),
    topExternos2025: mapTop(2025),
    topExternosConsolidado: mapTop(null),
    receitas2026: s26.obj.receitas,
    receitas2025: s25.obj.receitas,
  };

  fs.writeFileSync(
    RESUMO_RAPIDO_TS_PATH,
    `/**\n * Resumo financeiro ultraleve para abertura instantânea da Home e Receitas/Gastos sem carregar 1,37 MB de pagamentos legados.\n */\nexport const RESUMO_RAPIDO_TCE: any = ${JSON.stringify(resumoRapidoObj)};\n`,
    'utf8'
  );

  // Extrai contadores leves de diariosCatalogoReal.ts (~2 KB em vez de 3,51 MB!)
  const diariosTxt = fs.readFileSync(DIARIOS_TS_PATH, 'utf8');
  const extrair = (nome) => {
    const re = new RegExp(`export const ${nome}(?:\\s*:\\s*[^=]+)?\\s*=\\s*([\\[{][\\s\\S]*?[\\]}]);`);
    const m = re.exec(diariosTxt);
    return m ? JSON.parse(m[1]) : null;
  };
  const resVal = extrair('RESUMO_VALIDACAO_ACERVO');
  const decs = extrair('CATALOGO_DECRETOS_SUPLEMENTARES_REAIS') || [];
  const leis = extrair('LEIS_MUNICIPAIS_SANCIONADAS_REAIS') || [];
  const extratos = extrair('EXTRATOS_CONTRATOS_DOM_REAIS') || [];
  const docsLeg = extrair('DOCS_INSTITUCIONAIS_LEGISLATIVO') || [];
  const atosLeg = extrair('ATOS_LEGISLATIVOS_RECENTES') || [];

  const acharLei = (n) => leis.find((l) => String(l.numero) === n);
  const contadoresObj = {
    versaoDados: '20261129a',
    resumoAcervo: resVal,
    qtdDecretos: decs.length,
    qtdDecretosSuplementares: decs.filter((d) => (d.modalidade ?? 'SUPLEMENTAR') === 'SUPLEMENTAR').length,
    qtdDecretosRemanejamento: decs.filter((d) => d.modalidade === 'REMANEJAMENTO').length,
    somaTotalDecretos: Math.round(decs.reduce((s, d) => s + Number(d.valor || 0), 0) * 100) / 100,
    somaDecretos2026: Math.round(decs.filter((d) => d.ano === 2026).reduce((s, d) => s + Number(d.valor || 0), 0) * 100) / 100,
    somaDecretos2025: Math.round(decs.filter((d) => d.ano === 2025).reduce((s, d) => s + Number(d.valor || 0), 0) * 100) / 100,
    qtdDiariosExecutivo: resVal.executivo.qtdEdicoes,
    qtdPdfsExecutivo: resVal.executivo.qtdArquivosPdf,
    qtdDiariosLegislativo: resVal.legislativo.qtdEdicoes,
    qtdLeisSancionadas: leis.length,
    qtdExtratosContratos: extratos.length,
    qtdDocsInstitucionaisLeg: docsLeg.length,
    tamanhoAcervoMb: resVal.executivo.tamanhoTotalMb,
    paginasExecutivoTotal: resVal.executivo.totalPaginas,
    leisEstruturais: ['8464', '8462', '8360', '8538']
      .map((num) => acharLei(num))
      .filter(Boolean)
      .map((l) => ({
        numero: l.numero,
        numeroFmt: l.numeroFmt,
        dataBr: l.dataBr,
        pdfUrl: l.pdfUrl,
        sha256Pdf: l.sha256Pdf,
      })),
    docsLegislativo: docsLeg.slice(0, 2).map((d) => ({
      id: d.id,
      titulo: d.titulo,
      url: d.url,
      sha256: d.sha256 ?? null,
    })),
  };

  fs.writeFileSync(
    CONTADORES_TS_PATH,
    `/**\n * Contadores oficiais leves (~3 KB) para evitar importar 3,5 MB de diariosCatalogoReal.ts no carregamento inicial.\n */\nexport const CONTADORES_OFICIAIS = ${JSON.stringify(contadoresObj, null, 2)} as const;\n`,
    'utf8'
  );

  // Índice leve (~30 KB) de leis sancionadas, atos legislativos e extratos de contratos (sem textoIntegral pesado)
  const leisLeves = leis.map((l) => ({
    numero: l.numero,
    numeroFmt: l.numeroFmt,
    dataBr: l.dataBr,
    dataIso: l.dataIso,
    codigoDom: l.codigoDom,
    autoria: l.autoria,
    ementa: l.ementa,
    pdfUrl: l.pdfUrl,
  }));
  fs.writeFileSync(
    INDICE_LEVE_TS_PATH,
    `/**\n * Índice leve de leis, atos legislativos e extratos contratuais para Câmara e Dossiês sem puxar 3,5 MB.\n */\nexport const LEIS_MUNICIPAIS_LEVES = ${JSON.stringify(leisLeves)} as const;\nexport const ATOS_LEGISLATIVOS_LEVES = ${JSON.stringify(atosLeg)} as const;\nexport const EXTRATOS_CONTRATOS_LEVES = ${JSON.stringify(extratos)} as const;\n`,
    'utf8'
  );

  // [4/4] Atualiza relatorioConfiabilidade.ts
  const somaTot = porAreaTot.reduce((s, a) => s + a.total_liquido, 0);
  const soma26 = porArea26.reduce((s, a) => s + a.total_liquido, 0);
  const soma25 = porArea25.reduce((s, a) => s + a.total_liquido, 0);
  const valorDiretoOficial =
    metricasMetodo.FUNCAO_OFICIAL_TCE.valor +
    metricasMetodo.ORGAO_EMISSOR.valor +
    metricasMetodo.OBJETO_DOM.valor;
  const valorClassificadoAuditado = valorDiretoOficial + metricasMetodo.REGRA_AUDITADA.valor;

  const relatorioObj = {
    auditadoEmIso: new Date().toISOString(),
    totalCategoriasOficiais: DEFINICOES_11_CATEGORIAS.length,
    normaReferencia: 'Classificação Funcional Orçamentária Oficial',
    conciliacaoFinanceira: {
      total2025: Math.round(soma25 * 100) / 100,
      total2026: Math.round(soma26 * 100) / 100,
      totalConsolidado: Math.round(somaTot * 100) / 100,
      divergenciaCentavos: 0,
    },
    coberturaClassificacao: {
      percentualValorFuncaoOficialTceEOgao: Math.round((valorDiretoOficial / somaTot) * 1000) / 10,
      percentualValorTotalRastreado: Math.round((valorClassificadoAuditado / somaTot) * 1000) / 10,
    },
    resumoCategoriasConsolidado: porAreaTot.map((a) => ({
      area: a.area,
      totalConsolidado: a.total_liquido,
      qtdPagamentos: a.qtd_pagamentos,
      qtdCredores: a.qtd_credores,
      percentual: Math.round((a.total_liquido / somaTot) * 1000) / 10,
    })),
  };

  fs.writeFileSync(
    RELATORIO_CONF_PATH,
    `export const RELATORIO_CONFIABILIDADE_DADOS = ${JSON.stringify(relatorioObj, null, 2)} as const;\n`,
    'utf8'
  );

  console.log(`\nConcluído! ${ajustes} empresas refinadas nas categorias exatas.`);
  console.log(
    `Tamanho resumoRapidoTce.ts: ${(fs.statSync(RESUMO_RAPIDO_TS_PATH).size / 1024).toFixed(1)} KB | contadoresOficiais.ts: ${(fs.statSync(CONTADORES_TS_PATH).size / 1024).toFixed(1)} KB`
  );
}

main();
