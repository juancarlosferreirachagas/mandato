/**
 * ============================================================================
 * RESUMO INTEGRAL DE EMPRESAS, INDICADORES DE AUDITORIA E CONEXÕES DOM
 * ============================================================================
 */

export interface ResumoModalidadeLicitacao {
  modalidade: string;
  total: number;
  qtdPagamentos: number;
  qtdEmpresas: number;
}

export const RESUMO_CONEXOES_OFICIAIS = {
  "geradoEm": "2026-11-28T23:31:23.661Z",
  "totalCredoresUnicos": 6741,
  "totalCredoresExternos": 6723,
  "totalPagamentos2025": 38874,
  "totalPagamentos2026": 27971,
  "totalConexoesDom": 1071,
  "totalEmpresasConectadasDom": 626,
  "tiposAtoDom": {
    "CONTRATO": 22,
    "CONVENIO": 18,
    "ATO_OFICIAL": 258,
    "PORTARIA_FISCAL": 734,
    "ADITIVO": 19,
    "DISPENSA": 12,
    "HOMOLOGACAO": 5,
    "ATA_RP": 3
  },
  "modalidadesLicitacao2026": [
    {
      "modalidade": "Não aplicável / Outros",
      "total": 1459483950.21,
      "qtdPagamentos": 13088,
      "qtdEmpresas": 2709
    },
    {
      "modalidade": "Pregão",
      "total": 867479113,
      "qtdPagamentos": 4593,
      "qtdEmpresas": 567
    },
    {
      "modalidade": "Concorrência",
      "total": 428520416.69,
      "qtdPagamentos": 366,
      "qtdEmpresas": 43
    },
    {
      "modalidade": "CONCURSO",
      "total": 117033066.17,
      "qtdPagamentos": 3996,
      "qtdEmpresas": 497
    },
    {
      "modalidade": "INEXIGÍVEL",
      "total": 62015293.8,
      "qtdPagamentos": 1756,
      "qtdEmpresas": 309
    },
    {
      "modalidade": "Dispensa de Licitação",
      "total": 50328551.01,
      "qtdPagamentos": 1867,
      "qtdEmpresas": 246
    }
  ],
  "indicadoresAuditoria": {
    "totalPagoExternosConsolidado": 6718285247.08,
    "top10Valor": 2482157711.03,
    "top10Percentual": 36.9,
    "top50Valor": 4725814681.98,
    "top50Percentual": 70.3,
    "contratacoesDiretas2026Valor": 112343844.81,
    "contratacoesDiretas2026Empresas": 555,
    "totalMovimentadoDecretos": 2828779855.07,
    "topSecretariasSuplementadas": [
      {
        "orgao": "Secretaria de Educação",
        "valor": 571687268,
        "qtd": 83
      },
      {
        "orgao": "Secretaria da Saúde",
        "valor": 517126961.45,
        "qtd": 161
      },
      {
        "orgao": "Transporte e Mobilidade Urbana",
        "valor": 345730844.83,
        "qtd": 31
      },
      {
        "orgao": "Obras e Infraestrutura",
        "valor": 204862831.64,
        "qtd": 69
      },
      {
        "orgao": "Encargos Gerais e Precatórios",
        "valor": 138167660.35,
        "qtd": 24
      },
      {
        "orgao": "Zeladoria e Administrações Regionais",
        "valor": 92153790.18,
        "qtd": 21
      }
    ],
    "topSecretariasCedentes": [
      {
        "orgao": "Encargos Gerais e Precatórios",
        "valor": 436965465.75,
        "qtd": 53
      },
      {
        "orgao": "Secretaria de Educação",
        "valor": 323973603.46,
        "qtd": 68
      },
      {
        "orgao": "Secretaria da Saúde",
        "valor": 161724214.81,
        "qtd": 55
      },
      {
        "orgao": "Transporte e Mobilidade Urbana",
        "valor": 91275573.47,
        "qtd": 26
      },
      {
        "orgao": "Zeladoria e Administrações Regionais",
        "valor": 62300075.13,
        "qtd": 15
      },
      {
        "orgao": "Gestão e Recursos Humanos",
        "valor": 28549578.48,
        "qtd": 15
      }
    ],
    "balancoSecretarias": [
      {
        "orgao": "Secretaria de Educação",
        "recebido": 571687268,
        "anulado": 323973603.46,
        "saldoLiquido": 247713664.54,
        "remanejadoNaPropriaPasta": 323973603.46,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 145050578.74,
        "recursoNovo": 102663085.8,
        "qtdRecebeu": 83,
        "qtdCedeu": 68
      },
      {
        "orgao": "Secretaria da Saúde",
        "recebido": 517126961.45,
        "anulado": 161724214.81,
        "saldoLiquido": 355402746.64,
        "remanejadoNaPropriaPasta": 160779801.46,
        "cedidoParaOutrasPastas": 944413.35,
        "recebidoDeOutrasPastas": 102000000,
        "recursoNovo": 254347159.99,
        "qtdRecebeu": 161,
        "qtdCedeu": 55
      },
      {
        "orgao": "Encargos Gerais e Precatórios",
        "recebido": 138167660.35,
        "anulado": 436965465.75,
        "saldoLiquido": -298797805.4,
        "remanejadoNaPropriaPasta": 119587890.99,
        "cedidoParaOutrasPastas": 317377574.76,
        "recebidoDeOutrasPastas": 12390793.22,
        "recursoNovo": 6188976.14,
        "qtdRecebeu": 24,
        "qtdCedeu": 53
      },
      {
        "orgao": "Transporte e Mobilidade Urbana",
        "recebido": 345730844.83,
        "anulado": 91275573.47,
        "saldoLiquido": 254455271.36,
        "remanejadoNaPropriaPasta": 91275573.47,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 254455271.36,
        "qtdRecebeu": 31,
        "qtdCedeu": 26
      },
      {
        "orgao": "Obras e Infraestrutura",
        "recebido": 204862831.64,
        "anulado": 26370486.9,
        "saldoLiquido": 178492344.74,
        "remanejadoNaPropriaPasta": 26330486.9,
        "cedidoParaOutrasPastas": 40000,
        "recebidoDeOutrasPastas": 23776417.04,
        "recursoNovo": 154755927.7,
        "qtdRecebeu": 69,
        "qtdCedeu": 24
      },
      {
        "orgao": "Zeladoria e Administrações Regionais",
        "recebido": 92153790.18,
        "anulado": 62300075.13,
        "saldoLiquido": 29853715.05,
        "remanejadoNaPropriaPasta": 59893695.26,
        "cedidoParaOutrasPastas": 2406379.87,
        "recebidoDeOutrasPastas": 22260094.92,
        "recursoNovo": 10000000,
        "qtdRecebeu": 21,
        "qtdCedeu": 15
      },
      {
        "orgao": "Desenvolvimento Social e Defesa Civil",
        "recebido": 64779123.68,
        "anulado": 13361010.37,
        "saldoLiquido": 51418113.31,
        "remanejadoNaPropriaPasta": 13361010.37,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 10000000,
        "recursoNovo": 41418113.31,
        "qtdRecebeu": 109,
        "qtdCedeu": 34
      },
      {
        "orgao": "Segurança Pública (GCM)",
        "recebido": 45163943.09,
        "anulado": 26484937.01,
        "saldoLiquido": 18679006.08,
        "remanejadoNaPropriaPasta": 24803766.71,
        "cedidoParaOutrasPastas": 1681170.3,
        "recebidoDeOutrasPastas": 5600000,
        "recursoNovo": 14760176.38,
        "qtdRecebeu": 56,
        "qtdCedeu": 48
      },
      {
        "orgao": "Proteção Animal",
        "recebido": 35253285.06,
        "anulado": 15891783.98,
        "saldoLiquido": 19361501.08,
        "remanejadoNaPropriaPasta": 9443100.73,
        "cedidoParaOutrasPastas": 6448683.25,
        "recebidoDeOutrasPastas": 22947007.34,
        "recursoNovo": 2863176.99,
        "qtdRecebeu": 16,
        "qtdCedeu": 13
      },
      {
        "orgao": "Gestão e Recursos Humanos",
        "recebido": 17857505.14,
        "anulado": 28549578.48,
        "saldoLiquido": -10692073.34,
        "remanejadoNaPropriaPasta": 14384558.69,
        "cedidoParaOutrasPastas": 14165019.79,
        "recebidoDeOutrasPastas": 533.46,
        "recursoNovo": 3472412.99,
        "qtdRecebeu": 12,
        "qtdCedeu": 15
      },
      {
        "orgao": "Câmara Municipal",
        "recebido": 13030000,
        "anulado": 24729850.57,
        "saldoLiquido": -11699850.57,
        "remanejadoNaPropriaPasta": 12530000,
        "cedidoParaOutrasPastas": 12199850.57,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 500000,
        "qtdRecebeu": 6,
        "qtdCedeu": 6
      },
      {
        "orgao": "Ciência, Tecnologia e Inovação",
        "recebido": 24644299.93,
        "anulado": 6984768.24,
        "saldoLiquido": 17659531.69,
        "remanejadoNaPropriaPasta": 6984768.24,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 17659531.69,
        "recursoNovo": 0,
        "qtdRecebeu": 27,
        "qtdCedeu": 19
      },
      {
        "orgao": "Desenvolvimento Urbano",
        "recebido": 19746722.58,
        "anulado": 3523722.58,
        "saldoLiquido": 16223000,
        "remanejadoNaPropriaPasta": 2925222.58,
        "cedidoParaOutrasPastas": 598500,
        "recebidoDeOutrasPastas": 360000,
        "recursoNovo": 16461500,
        "qtdRecebeu": 13,
        "qtdCedeu": 10
      },
      {
        "orgao": "Secretaria de Cultura",
        "recebido": 15607537.75,
        "anulado": 6905779.85,
        "saldoLiquido": 8701757.9,
        "remanejadoNaPropriaPasta": 6905779.85,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 4780470.33,
        "recursoNovo": 3921287.57,
        "qtdRecebeu": 16,
        "qtdCedeu": 10
      },
      {
        "orgao": "Governo Municipal",
        "recebido": 7970500,
        "anulado": 14386500,
        "saldoLiquido": -6416000,
        "remanejadoNaPropriaPasta": 6470500,
        "cedidoParaOutrasPastas": 7916000,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 1500000,
        "qtdRecebeu": 18,
        "qtdCedeu": 20
      },
      {
        "orgao": "Esporte e Lazer",
        "recebido": 8790456.14,
        "anulado": 2610794.21,
        "saldoLiquido": 6179661.93,
        "remanejadoNaPropriaPasta": 2610640.29,
        "cedidoParaOutrasPastas": 153.92,
        "recebidoDeOutrasPastas": 94169.08,
        "recursoNovo": 6085646.77,
        "qtdRecebeu": 27,
        "qtdCedeu": 16
      },
      {
        "orgao": "IPREF (Previdência Municipal)",
        "recebido": 5033000,
        "anulado": 5033000,
        "saldoLiquido": 0,
        "remanejadoNaPropriaPasta": 5033000,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 8,
        "qtdCedeu": 8
      },
      {
        "orgao": "Secretaria de Habitação",
        "recebido": 5139229.25,
        "anulado": 4561754.25,
        "saldoLiquido": 577475,
        "remanejadoNaPropriaPasta": 2769729.25,
        "cedidoParaOutrasPastas": 1792025,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 2369500,
        "qtdRecebeu": 14,
        "qtdCedeu": 12
      },
      {
        "orgao": "Secretaria da Fazenda",
        "recebido": 5583951.47,
        "anulado": 982108.93,
        "saldoLiquido": 4601842.54,
        "remanejadoNaPropriaPasta": 982108.93,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 4078702.81,
        "recursoNovo": 523139.73,
        "qtdRecebeu": 17,
        "qtdCedeu": 13
      },
      {
        "orgao": "Reserva de Contingência",
        "recebido": 0,
        "anulado": 5686103.4,
        "saldoLiquido": -5686103.4,
        "remanejadoNaPropriaPasta": 0,
        "cedidoParaOutrasPastas": 5686103.4,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 0,
        "qtdCedeu": 6
      },
      {
        "orgao": "Serviços Públicos",
        "recebido": 2444927.25,
        "anulado": 2410547.43,
        "saldoLiquido": 34379.82,
        "remanejadoNaPropriaPasta": 2410547.43,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 34379.82,
        "qtdRecebeu": 10,
        "qtdCedeu": 9
      },
      {
        "orgao": "Justiça e Procuradoria",
        "recebido": 2506074.8,
        "anulado": 46169.08,
        "saldoLiquido": 2459905.72,
        "remanejadoNaPropriaPasta": 5000,
        "cedidoParaOutrasPastas": 41169.08,
        "recebidoDeOutrasPastas": 2501074.8,
        "recursoNovo": 0,
        "qtdRecebeu": 2,
        "qtdCedeu": 2
      },
      {
        "orgao": "Desenvolvimento Econômico e Trabalho",
        "recebido": 437685.72,
        "anulado": 2007625,
        "saldoLiquido": -1569939.28,
        "remanejadoNaPropriaPasta": 90000,
        "cedidoParaOutrasPastas": 1917625,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 347685.72,
        "qtdRecebeu": 2,
        "qtdCedeu": 3
      },
      {
        "orgao": "Fundo Social de Solidariedade",
        "recebido": 1500000,
        "anulado": 5000,
        "saldoLiquido": 1495000,
        "remanejadoNaPropriaPasta": 0,
        "cedidoParaOutrasPastas": 5000,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 1500000,
        "qtdRecebeu": 1,
        "qtdCedeu": 1
      },
      {
        "orgao": "Controladoria Geral do Município",
        "recebido": 476400.23,
        "anulado": 476400.23,
        "saldoLiquido": 0,
        "remanejadoNaPropriaPasta": 476400.23,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 4,
        "qtdCedeu": 4
      },
      {
        "orgao": "Encargos Especiais do Município",
        "recebido": 314393.33,
        "anulado": 314393.33,
        "saldoLiquido": 0,
        "remanejadoNaPropriaPasta": 314393.33,
        "cedidoParaOutrasPastas": 0,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 1,
        "qtdCedeu": 1
      },
      {
        "orgao": "Direitos Humanos",
        "recebido": 80000,
        "anulado": 316250,
        "saldoLiquido": -236250,
        "remanejadoNaPropriaPasta": 80000,
        "cedidoParaOutrasPastas": 236250,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 2,
        "qtdCedeu": 3
      },
      {
        "orgao": "Procon Guarulhos",
        "recebido": 70000,
        "anulado": 90280.9,
        "saldoLiquido": -20280.9,
        "remanejadoNaPropriaPasta": 70000,
        "cedidoParaOutrasPastas": 20280.9,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 3,
        "qtdCedeu": 5
      },
      {
        "orgao": "Casa Civil / Articulação Institucional",
        "recebido": 64455.6,
        "anulado": 87629.84,
        "saldoLiquido": -23174.24,
        "remanejadoNaPropriaPasta": 64455.6,
        "cedidoParaOutrasPastas": 23174.24,
        "recebidoDeOutrasPastas": 0,
        "recursoNovo": 0,
        "qtdRecebeu": 3,
        "qtdCedeu": 5
      }
    ],
    "coberturaBalanco": {
      "decretosConciliados": 752,
      "totalDecretos": 843,
      "valorConciliado": 2146222847.47
    }
  }
} as const;
