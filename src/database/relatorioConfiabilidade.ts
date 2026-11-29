/**
 * Relatório automático de confiabilidade, conciliação e rastreabilidade das 11 categorias.
 */
export const RELATORIO_CONFIABILIDADE_DADOS = {
  "auditadoEmIso": "2026-11-29T00:04:32.212Z",
  "totalCategoriasOficiais": 11,
  "normaReferencia": "Portaria Federal MOG nº 42/1999 (Funções e Subfunções de Governo — TCE-SP Audesp)",
  "conciliacaoFinanceira": {
    "total2025": 6335579491.38,
    "total2026": 4870640588.22,
    "totalConsolidado": 11206220079.6,
    "divergenciaCentavos": 0
  },
  "coberturaClassificacao": {
    "percentualValorFuncaoOficialTceEOgao": 98.1,
    "percentualValorTotalRastreado": 99.2,
    "detalhePorCamada": [
      {
        "camada": "Função Oficial de Governo no TCE-SP (ponderada por R$ pago)",
        "credores": 3944,
        "valor": 10972097590.42
      },
      {
        "camada": "Órgão Pagador Exclusivo (Câmara Municipal e IPREM)",
        "credores": 212,
        "valor": 3143687.59
      },
      {
        "camada": "Objeto Contratual Extraído do PDF do Diário Oficial (DOM)",
        "credores": 29,
        "valor": 17303578.33
      },
      {
        "camada": "Atividade / Consórcio Auditado (fornecedores exclusivos de 2025)",
        "credores": 77,
        "valor": 123136523.18
      },
      {
        "camada": "Custeio Administrativo Geral (2025 sem função detalhada na API)",
        "credores": 2479,
        "valor": 90538700.08
      }
    ]
  },
  "resumoCategoriasConsolidado": [
    {
      "area": "Saúde & Hospitais",
      "totalConsolidado": 2676353656.05,
      "qtdPagamentos": 15672,
      "qtdCredores": 1227,
      "percentual": 23.9
    },
    {
      "area": "Educação & Creches",
      "totalConsolidado": 2564239092.19,
      "qtdPagamentos": 19182,
      "qtdCredores": 863,
      "percentual": 22.9
    },
    {
      "area": "Administração, Gestão & Tecnologia",
      "totalConsolidado": 1979948906.85,
      "qtdPagamentos": 9678,
      "qtdCredores": 2766,
      "percentual": 17.7
    },
    {
      "area": "Urbanismo, Obras & Limpeza Urbana",
      "totalConsolidado": 1138140375.63,
      "qtdPagamentos": 2853,
      "qtdCredores": 232,
      "percentual": 10.2
    },
    {
      "area": "Dívida Pública, Encargos & Precatórios",
      "totalConsolidado": 1065744285.84,
      "qtdPagamentos": 9770,
      "qtdCredores": 1016,
      "percentual": 9.5
    },
    {
      "area": "Previdência Municipal (IPREM)",
      "totalConsolidado": 894110797.63,
      "qtdPagamentos": 2206,
      "qtdCredores": 88,
      "percentual": 8
    },
    {
      "area": "Transporte & Mobilidade Urbana",
      "totalConsolidado": 429358171.42,
      "qtdPagamentos": 908,
      "qtdCredores": 38,
      "percentual": 3.8
    },
    {
      "area": "Poder Legislativo (Câmara Municipal)",
      "totalConsolidado": 252149879.41,
      "qtdPagamentos": 2667,
      "qtdCredores": 304,
      "percentual": 2.3
    },
    {
      "area": "Assistência Social & Direitos Humanos",
      "totalConsolidado": 171972970.87,
      "qtdPagamentos": 2457,
      "qtdCredores": 107,
      "percentual": 1.5
    },
    {
      "area": "Cultura, Esporte & Lazer",
      "totalConsolidado": 20217233.47,
      "qtdPagamentos": 314,
      "qtdCredores": 47,
      "percentual": 0.2
    },
    {
      "area": "Segurança & Guarda Civil (GCM)",
      "totalConsolidado": 13984710.24,
      "qtdPagamentos": 706,
      "qtdCredores": 53,
      "percentual": 0.1
    }
  ]
} as const;
