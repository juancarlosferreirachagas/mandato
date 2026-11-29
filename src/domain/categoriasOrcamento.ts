/**
 * ============================================================================
 * TAXONOMIA OFICIAL DE CATEGORIAS ORÇAMENTÁRIAS (PORTARIA MOG Nº 42/1999)
 * Projeto: Fiscaliza Guarulhos (IBGE 3518800)
 * ============================================================================
 * Fonte única das 11 áreas temáticas do portal, 100% alinhadas às Funções de
 * Governo oficiais do TCE-SP / Secretaria do Tesouro Nacional, evitando que
 * dívida pública, precatórios, Câmara Municipal, cultura ou obras fiquem
 * misturados em uma categoria genérica de "Administração".
 * ============================================================================
 */

export interface CategoriaOrcamentoOficial {
  nome: string;
  codigoFuncoes: string;
  cor: string;
  explicacaoCurta: string;
  notaMetodologica?: string;
}

export const CATEGORIAS_ORCAMENTO_OFICIAIS: readonly CategoriaOrcamentoOficial[] = [
  {
    nome: 'Saúde & Hospitais',
    codigoFuncoes: 'Função 10 · Saúde',
    cor: '#059669',
    explicacaoCurta:
      'Hospitais municipais (HMU, HMCA, HMPB), UPAs 24h, UBS, SAMU, medicamentos, insumos e contratos de gestão.',
  },
  {
    nome: 'Educação & Creches',
    codigoFuncoes: 'Função 12 · Educação',
    cor: '#1e5fa8',
    explicacaoCurta:
      'Escolas da Prefeitura (EPGs), creches parceiras, merenda escolar, uniformes, zeladoria escolar e FUNDEB.',
  },
  {
    nome: 'Administração, Gestão & Tecnologia',
    codigoFuncoes: 'Funções 04, 02/03, 19 · Gestão, TI e Justiça',
    cor: '#162b4d',
    explicacaoCurta:
      'Folha salarial centralizada (Secretaria de Gestão), vale-alimentação dos servidores, sistemas de TI e apoio administrativo.',
  },
  {
    nome: 'Urbanismo, Obras & Limpeza Urbana',
    codigoFuncoes: 'Funções 15, 16, 17, 18 · Obras, Saneamento e Ambiente',
    cor: '#d97706',
    explicacaoCurta:
      'Coleta de lixo, varrição, iluminação pública (PPP), macrodrenagem, pavimentação, habitação e proteção ambiental/animal.',
  },
  {
    nome: 'Previdência Municipal (IPREM)',
    codigoFuncoes: 'Função 09 · Previdência Social (RPPS)',
    cor: '#7c3aed',
    explicacaoCurta:
      'Aposentadorias e pensões dos servidores municipais inativos e pensionistas vinculados ao IPREM.',
  },
  {
    nome: 'Dívida Pública, Encargos & Precatórios',
    codigoFuncoes: 'Função 28 · Encargos Especiais',
    cor: '#c5221f',
    explicacaoCurta:
      'Precatórios judiciais (TJSP), parcelamentos previdenciários (INSS/PGFN), PASEP e amortização de financiamentos.',
  },
  {
    nome: 'Transporte & Mobilidade Urbana',
    codigoFuncoes: 'Função 26 · Transporte',
    cor: '#0891b2',
    explicacaoCurta:
      'Subsídio tarifário dos ônibus municipais, fiscalização eletrônica, semáforos e engenharia de tráfego.',
  },
  {
    nome: 'Poder Legislativo (Câmara Municipal)',
    codigoFuncoes: 'Função 01 · Legislativa',
    cor: '#334155',
    explicacaoCurta:
      'Folha de pagamento, custeio operacional, tecnologia e contratos administrativos da Câmara Municipal de Guarulhos.',
  },
  {
    nome: 'Assistência Social & Direitos Humanos',
    codigoFuncoes: 'Funções 08, 11, 14 · Assistência, Trabalho e Cidadania',
    cor: '#db2777',
    explicacaoCurta:
      'CRAS, CREAS, acolhimento institucional, entidades socioassistenciais, qualificação profissional e direitos humanos.',
  },
  {
    nome: 'Cultura, Esporte & Lazer',
    codigoFuncoes: 'Funções 13 e 27 · Cultura e Desporto',
    cor: '#ca8a04',
    explicacaoCurta:
      'Eventos culturais, teatros, bibliotecas, centros esportivos, escolinhas comunitárias e lazer nos bairros.',
  },
  {
    nome: 'Segurança & Guarda Civil (GCM)',
    codigoFuncoes: 'Função 06 · Segurança Pública e Defesa Civil',
    cor: '#0f766e',
    explicacaoCurta:
      'Viaturas, videomonitoramento, equipamentos da Guarda Civil Municipal, Defesa Civil e apoio ao Corpo de Bombeiros.',
    notaMetodologica:
      'A folha salarial centralizada dos guardas é contabilizada na Secretaria de Gestão.',
  },
] as const;

export const NOMES_CATEGORIAS_OFICIAIS: string[] = CATEGORIAS_ORCAMENTO_OFICIAIS.map((c) => c.nome);

export const CORES_CATEGORIAS_GRAFICO: string[] = CATEGORIAS_ORCAMENTO_OFICIAIS.map((c) => c.cor);
