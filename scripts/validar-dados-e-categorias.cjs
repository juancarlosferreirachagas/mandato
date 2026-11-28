/**
 * ============================================================================
 * VALIDADOR E CONCILIADOR DE CATEGORIAS, ÁREAS E SALDOS (TCE-SP + DOM-GRU)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * 1. Audita todos os 6.741 credores em `public/dados/credores-completo.json`,
 *    eliminando distorções de "primeira linha do CSV" (ex.: IPREM fora de
 *    Previdência, Sodexo inflando Saúde, Maternidade Jesus José e Maria em
 *    Administração em 2025, Guarulhos Luz em Administração em 2025, INSS em
 *    Assistência Social em 2025).
 * 2. Recalcula `porArea` para 2025, 2026 e Consolidado de forma 100%
 *    conciliada centavo a centavo com o Total Pago em toda a plataforma.
 * 3. Sincroniza `conexoes-empresas-dom.json`, `contingenciaOficialGuarulhos.ts`,
 *    `contingenciaOficialGuarulhos2025.ts` e `resumoConexoesOficiais.ts`
 *    (incluindo correção de "Órgão 99" -> "Reserva de Contingência" e
 *    "Órgão 31" -> "Encargos Especiais").
 * ============================================================================
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const CREDORES_PATH = path.join(ROOT, 'public', 'dados', 'credores-completo.json');
const CONEXOES_PATH = path.join(ROOT, 'public', 'dados', 'conexoes-empresas-dom.json');
const SNAP26_PATH = path.join(ROOT, 'src', 'database', 'contingenciaOficialGuarulhos.ts');
const SNAP25_PATH = path.join(ROOT, 'src', 'database', 'contingenciaOficialGuarulhos2025.ts');
const RESUMO_PATH = path.join(ROOT, 'src', 'database', 'resumoConexoesOficiais.ts');

const DEFINICOES_AREAS = [
  {
    area: 'Saúde & Hospitais',
    icone: 'saude',
    explicacao_pratica:
      'Hospitais municipais (HMU, HMCA, HMPB), UPAs 24h, UBS, SAMU, remédios, limpeza hospitalar e contratos de gestão.',
  },
  {
    area: 'Educação & Creches',
    icone: 'educacao',
    explicacao_pratica:
      'Escolas da Prefeitura (EPGs), creches parceiras, merenda escolar, uniformes, zeladoria escolar e magistério (FUNDEB).',
  },
  {
    area: 'Administração, Finanças & Legislativo',
    icone: 'administracao',
    explicacao_pratica:
      'Folha centralizada (Secretaria de Gestão), Câmara Municipal, vale-alimentação dos servidores, tecnologia, precatórios e INSS.',
  },
  {
    area: 'Previdência Municipal (IPREM)',
    icone: 'previdencia',
    explicacao_pratica:
      'Aposentadorias e pensões dos servidores municipais aposentados pelo IPREM e gestão atuarial previdenciária.',
  },
  {
    area: 'Limpeza Urbana, Obras & Bairros',
    icone: 'obras',
    explicacao_pratica:
      'Coleta de lixo, varrição, aterro sanitário, iluminação pública (PPP), drenagem de rios, pavimentação e obras.',
  },
  {
    area: 'Transporte & Trânsito',
    icone: 'transporte',
    explicacao_pratica:
      'Subsídio tarifário das linhas municipais de ônibus, sinalização semafórica, radares e engenharia de tráfego.',
  },
  {
    area: 'Assistência Social & Cidadania',
    icone: 'assistencia',
    explicacao_pratica:
      'CRAS, CREAS, acolhimento institucional, proteção à criança, idoso, pessoa com deficiência e combate à vulnerabilidade.',
  },
  {
    area: 'Segurança & Guarda Civil (GCM)',
    icone: 'seguranca',
    explicacao_pratica:
      'Equipamentos, viaturas, videomonitoramento, Defesa Civil e apoio ao Corpo de Bombeiros (folha salarial na Sec. de Gestão).',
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

/**
 * Classificação auditada para fornecedores transversais ou entes públicos
 * onde a primeira linha do CSV causava distorção de categoria.
 */
function corrigirAreaDeterministica(item) {
  const cnpj = String(item.c || '');
  const nome = norm(item.n);
  const atual = item.a || 'Administração, Finanças & Legislativo';

  // 1. Previdência Municipal (IPREM e regimes próprios)
  if (
    cnpj === '52373396000116' ||
    nome.includes('INSTITUTO DE PREVID DOS FUNC PUBL MUN DE GUARULHOS') ||
    nome.includes('IPREM') ||
    nome.includes('IPREF') ||
    nome.includes('SP PREVCOM') ||
    nome.includes('SAO PAULO PREVIDENCIA SPPREV')
  ) {
    return 'Previdência Municipal (IPREM)';
  }

  // 2. Auxílio-alimentação centralizado de todos os servidores municipais (Ctr 33601/2020 DLC)
  //    e encargos patronais gerais (INSS, PASEP, Bancos, Tribunal de Justiça / Precatórios)
  if (
    cnpj === '69034668000156' || // Sodexo / Pluxee (vale-alimentação geral dos servidores)
    cnpj.startsWith('29979036') || // INSS (parcelamentos e encargos previdenciários RGPS)
    cnpj === '51174001000193' || // TJSP (precatórios judiciais)
    cnpj === '49811037000199' || // Câmara Municipal
    cnpj === '46319000001040' || // Secretaria de Gestão (folha centralizada)
    cnpj === '46319000000583' || // Secretaria de Justiça
    nome.includes('INSTITUTO NACIONAL DO SEGURO SOCIAL') ||
    nome.includes('TRIBUNAL DE JUSTICA') ||
    nome.includes('TRIBUNAL REGIONAL DO TRABALHO') ||
    nome.includes('SECRETARIA DE GESTAO')
  ) {
    return 'Administração, Finanças & Legislativo';
  }

  // 3. Hospitais, maternidades e entidades de saúde conhecidas
  if (
    cnpj === '46319000000664' || // Secretaria da Saúde
    cnpj === '43987668000187' || // Associação Beneficente Jesus, José e Maria (Maternidade JJM)
    cnpj === '47708771000100' || // Santa Casa SBC (HMU)
    cnpj === '50351626000110' || // Beneficência Hospitalar Cesário Lange (HMCA / UPAs)
    cnpj === '49052533000106' || // Stella Maris
    nome.includes('JESUS, JOSE E MARIA') ||
    nome.includes('SANTA CASA') ||
    nome.includes('STELLA MARIS') ||
    nome.includes('HOSPITAL')
  ) {
    return 'Saúde & Hospitais';
  }

  // 4. Educação e creches
  if (
    cnpj === '46319000000745' || // Secretaria de Educação
    nome === 'SECRETARIA DE EDUCACAO'
  ) {
    return 'Educação & Creches';
  }

  // 5. Iluminação pública, resíduos, drenagem e obras urbanas
  if (
    cnpj === '49760943000101' || // Guarulhos Luz SPE (PPP Iluminação Pública)
    nome.includes('GUARULHOS LUZ') ||
    nome.includes('SUSTENTARE SANEAMENTO') ||
    nome.includes('CDR PEDREIRA') ||
    nome.includes('CONSORCIO LIMPA GUARULHOS') ||
    nome.includes('CONSORCIO RIO BAQUIRIVU') ||
    nome.includes('CONSORCIO GUARULHOS SUSTENTAVEL')
  ) {
    return 'Limpeza Urbana, Obras & Bairros';
  }

  // 6. Transporte público e trânsito
  if (
    nome.includes('VIACAO CAMPO DOS OUROS') ||
    nome.includes('EMPRESA DE ONIBUS VILA GALVAO') ||
    nome.includes('VIACAO URBANA GUARULHOS') ||
    nome.includes('GUARUPASS')
  ) {
    return 'Transporte & Trânsito';
  }

  // 7. Segurança e Defesa Civil
  if (
    nome.includes('COORDENADORIA MUNICIPAL DE PROTECAO E DEFESA CIVIL') ||
    nome.includes('CORPO DE BOMBEIROS DA POLICIA MILITAR')
  ) {
    return 'Segurança & Guarda Civil (GCM)';
  }

  // Garante que toda área pertença exatamente às 8 categorias canônicas
  if (!DEFINICOES_AREAS.some((d) => d.area === atual)) {
    return 'Administração, Finanças & Legislativo';
  }
  return atual;
}

function ehRepasseInternoAuditado(cnpj, nomeRaw) {
  const c = String(cnpj || '');
  if (c.startsWith('46319000') || c === '49811037000199' || c === '52373396000116') {
    return true;
  }
  const n = norm(nomeRaw);
  return (
    n.startsWith('SECRETARIA ') ||
    n.startsWith('COORDENADORIA MUNICIPAL ') ||
    n.startsWith('PREFEITURA MUNICIPAL DE GUARULHOS') ||
    n.startsWith('CAMARA MUNICIPAL DE GUARULHOS') ||
    n.startsWith('INSTITUTO DE PREVID DOS FUNC PUBL MUN DE GUARULHOS') ||
    n.startsWith('FUNDO MUNICIPAL DE ')
  );
}

function calcularPorArea(itens, modoAno) {
  const mapa = new Map();
  for (const def of DEFINICOES_AREAS) {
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
    const g = mapa.get(it.a) || mapa.get('Administração, Finanças & Legislativo');
    g.total_liquido = Math.round((g.total_liquido + val) * 100) / 100;
    g.qtd_pagamentos += qtd;
    if (val > 0 || qtd > 0) g.qtd_credores += 1;
  }

  return [...mapa.values()].sort((a, b) => b.total_liquido - a.total_liquido);
}

function atualizarSnapshotArquivo(caminhoTs, constName, porAreaNovo, mapaAreasPorChave, mapaRepassePorChave) {
  const txt = fs.readFileSync(caminhoTs, 'utf8');
  const marker = `export const ${constName}: any = `;
  const idx = txt.indexOf(marker);
  if (idx < 0) throw new Error(`Marcador não encontrado em ${caminhoTs}`);
  const cabecalho = txt.slice(0, idx + marker.length);
  const corpoJson = txt.slice(idx + marker.length).trim().replace(/;$/, '');
  const obj = JSON.parse(corpoJson);

  obj.despesas.porArea = porAreaNovo;
  if (Array.isArray(obj.despesas.credores)) {
    for (const c of obj.despesas.credores) {
      if (mapaAreasPorChave.has(c.chave)) {
        c.area = mapaAreasPorChave.get(c.chave);
      }
      if (mapaRepassePorChave.has(c.chave)) {
        c.repasse_interno = mapaRepassePorChave.get(c.chave);
      }
    }
  }

  fs.writeFileSync(caminhoTs, `${cabecalho}${JSON.stringify(obj)};\n`, 'utf8');
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(CREDORES_PATH, 'utf8'));
  let alteradosArea = 0;
  let alteradosRepasse = 0;

  const mapaAreas = new Map();
  const mapaRepasse = new Map();

  for (const it of pkg.itens) {
    const novaArea = corrigirAreaDeterministica(it);
    if (novaArea !== it.a) {
      alteradosArea++;
      it.a = novaArea;
    }
    const novoRep = ehRepasseInternoAuditado(it.c, it.n);
    if (Boolean(it.r) !== novoRep) {
      alteradosRepasse++;
      if (novoRep) it.r = 1;
      else delete it.r;
    }
    mapaAreas.set(it.k, it.a);
    mapaRepasse.set(it.k, Boolean(it.r));
  }

  // Reordena itens por total consolidado decrescente
  pkg.itens.sort((a, b) => (b.t25 || 0) + (b.t26 || 0) - ((a.t25 || 0) + (a.t26 || 0)));
  fs.writeFileSync(CREDORES_PATH, JSON.stringify(pkg), 'utf8');

  // Sincroniza área nas 1.071 conexões DOM
  const conexoes = JSON.parse(fs.readFileSync(CONEXOES_PATH, 'utf8'));
  for (const cx of conexoes) {
    if (mapaAreas.has(cx.chave)) {
      cx.area = mapaAreas.get(cx.chave);
    }
  }
  fs.writeFileSync(CONEXOES_PATH, JSON.stringify(conexoes), 'utf8');

  // Recalcula porArea exato em 2025 e 2026 e sincroniza snapshots locais
  const porArea26 = calcularPorArea(pkg.itens, 2026);
  const porArea25 = calcularPorArea(pkg.itens, 2025);
  const porAreaTot = calcularPorArea(pkg.itens, null);

  atualizarSnapshotArquivo(SNAP26_PATH, 'SNAPSHOT_TCE_GUARULHOS_2026', porArea26, mapaAreas, mapaRepasse);
  atualizarSnapshotArquivo(SNAP25_PATH, 'SNAPSHOT_TCE_GUARULHOS_2025', porArea25, mapaAreas, mapaRepasse);

  // Atualiza resumoConexoesOficiais.ts (Curva ABC + rótulos limpos de Órgão 99 e 31)
  const resTxt = fs.readFileSync(RESUMO_PATH, 'utf8');
  const markerRes = 'export const RESUMO_CONEXOES_OFICIAIS = ';
  const idxRes = resTxt.indexOf(markerRes);
  const preRes = resTxt.slice(0, idxRes + markerRes.length);
  const resObj = JSON.parse(resTxt.slice(idxRes + markerRes.length).replace(/\s*as const;\s*$/, ''));

  const externos = pkg.itens.filter((c) => !c.r);
  const somaExt = externos.reduce((s, c) => s + (c.t25 || 0) + (c.t26 || 0), 0);
  const somaTop10 = externos.slice(0, 10).reduce((s, c) => s + (c.t25 || 0) + (c.t26 || 0), 0);
  const somaTop50 = externos.slice(0, 50).reduce((s, c) => s + (c.t25 || 0) + (c.t26 || 0), 0);

  resObj.totalCredoresUnicos = pkg.itens.length;
  resObj.totalCredoresExternos = externos.length;
  resObj.geradoEm = new Date().toISOString();

  if (resObj.indicadoresAuditoria) {
    resObj.indicadoresAuditoria.totalPagoExternosConsolidado = Math.round(somaExt * 100) / 100;
    resObj.indicadoresAuditoria.top10Valor = Math.round(somaTop10 * 100) / 100;
    resObj.indicadoresAuditoria.top10Percentual = Math.round((somaTop10 / somaExt) * 1000) / 10;
    resObj.indicadoresAuditoria.top50Valor = Math.round(somaTop50 * 100) / 100;
    resObj.indicadoresAuditoria.top50Percentual = Math.round((somaTop50 / somaExt) * 1000) / 10;

    const renomearOrgao = (nome) => {
      if (nome === 'Órgão 99') return 'Reserva de Contingência';
      if (nome === 'Órgão 31') return 'Encargos Especiais do Município';
      return nome;
    };

    if (Array.isArray(resObj.indicadoresAuditoria.balancoSecretarias)) {
      for (const b of resObj.indicadoresAuditoria.balancoSecretarias) {
        b.orgao = renomearOrgao(b.orgao);
      }
    }
    if (Array.isArray(resObj.indicadoresAuditoria.topSecretariasSuplementadas)) {
      for (const s of resObj.indicadoresAuditoria.topSecretariasSuplementadas) {
        s.orgao = renomearOrgao(s.orgao);
      }
    }
    if (Array.isArray(resObj.indicadoresAuditoria.topSecretariasCedentes)) {
      for (const s of resObj.indicadoresAuditoria.topSecretariasCedentes) {
        s.orgao = renomearOrgao(s.orgao);
      }
    }
  }

  fs.writeFileSync(RESUMO_PATH, `${preRes}${JSON.stringify(resObj, null, 2)} as const;\n`, 'utf8');

  console.log(`Credores auditados: ${pkg.itens.length} (${alteradosArea} áreas corrigidas, ${alteradosRepasse} flags de repasse ajustadas)`);
  console.log('\nNOVO RESUMO POR ÁREA (CONSOLIDADO 2025-2026):');
  for (const a of porAreaTot) {
    console.log(
      ` - ${a.area.padEnd(38)} | R$ ${a.total_liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | ${a.qtd_pagamentos} pags | ${a.qtd_credores} credores`
    );
  }
  const soma26 = porArea26.reduce((s, a) => s + a.total_liquido, 0);
  const soma25 = porArea25.reduce((s, a) => s + a.total_liquido, 0);
  console.log(`\nConciliação 2026: R$ ${soma26.toFixed(2)} | 2025: R$ ${soma25.toFixed(2)}`);
}

main();
