/**
 * Contadores oficiais leves (~3 KB) para evitar importar 3,5 MB de diariosCatalogoReal.ts no carregamento inicial.
 */
export const CONTADORES_OFICIAIS = {
  "versaoDados": "20261129a",
  "resumoAcervo": {
    "verificadoEmIso": "2026-11-29T00:06:31.317Z",
    "executivo": {
      "qtdEdicoes": 215,
      "qtdEdicoes2026": 96,
      "qtdEdicoes2025": 119,
      "qtdArquivosPdf": 223,
      "qtdValidadosSha256": 223,
      "falhasDownload": 0,
      "totalPaginas": 12086,
      "tamanhoTotalBytes": 1277760330,
      "tamanhoTotalMb": 1218.6,
      "primeiraData": "2025-01-01",
      "ultimaData": "2026-11-27",
      "menorCodigoDom": 3142,
      "maiorCodigoDom": 3623
    },
    "legislativo": {
      "qtdEdicoes": 140,
      "qtdEdicoes2026": 93,
      "qtdEdicoes2025": 47,
      "primeiraData": "2025-07-15",
      "ultimaData": "2026-11-24",
      "menorNumeroDol": 1,
      "maiorNumeroDol": 140,
      "docsInstitucionaisBaixados": 4,
      "atosRecentesMapeados": 36,
      "observacaoDownloadAnexo": "Catálogo integral (100% das edições públicas) validado via HTTP 200; download binário individual dos anexos DOL na Câmara Municipal exige validação humana de CAPTCHA (/pages/validar_captcha) no navegador."
    }
  },
  "qtdDecretos": 849,
  "qtdDecretosSuplementares": 724,
  "qtdDecretosRemanejamento": 125,
  "somaTotalDecretos": 2844197803.82,
  "somaDecretos2026": 2455663143.46,
  "somaDecretos2025": 388534660.36,
  "qtdDiariosExecutivo": 215,
  "qtdPdfsExecutivo": 223,
  "qtdDiariosLegislativo": 140,
  "qtdLeisSancionadas": 197,
  "qtdExtratosContratos": 20,
  "qtdDocsInstitucionaisLeg": 4,
  "tamanhoAcervoMb": 1218.6,
  "paginasExecutivoTotal": 12086,
  "leisEstruturais": [
    {
      "numero": "8464",
      "numeroFmt": "8.464",
      "dataBr": "29/12/2025",
      "pdfUrl": "https://diariooficial.guarulhos.sp.gov.br/uploads/pdf/277381807.pdf#page=1",
      "sha256Pdf": "ecd398a60d6801b8504828cf993253951cef9096746b4a97ea54349506e0c112"
    },
    {
      "numero": "8462",
      "numeroFmt": "8.462",
      "dataBr": "29/12/2025",
      "pdfUrl": "https://diariooficial.guarulhos.sp.gov.br/uploads/pdf/277381807.pdf#page=1",
      "sha256Pdf": "ecd398a60d6801b8504828cf993253951cef9096746b4a97ea54349506e0c112"
    },
    {
      "numero": "8360",
      "numeroFmt": "8.360",
      "dataBr": "04/07/2025",
      "pdfUrl": "https://diariooficial.guarulhos.sp.gov.br/uploads/pdf/1204070366.pdf#page=1",
      "sha256Pdf": "213d98788f3c466f71522e8bb482cfeb9732d37c693f458644af35d17186a406"
    },
    {
      "numero": "8538",
      "numeroFmt": "8.538",
      "dataBr": "24/07/2026",
      "pdfUrl": "https://diariooficial.guarulhos.sp.gov.br/uploads/pdf/1702802434.pdf#page=1",
      "sha256Pdf": "a6177d5ed20ef4590db0825e1f353ea1c9bd6352b160dec4f406ec5fe72e1b93"
    }
  ],
  "docsLegislativo": [
    {
      "id": "lei-organica-guarulhos",
      "titulo": "Lei Orgânica do Município de Guarulhos (Consolidada)",
      "url": "https://www.guarulhos.sp.leg.br/files/lei-organica-do-municipio.pdf",
      "sha256": "53f5319e9ae186dd57adb5086d7f26fb909b1e8d4ccdcf8fae395a8c70910e4f"
    },
    {
      "id": "regimento-interno-cmg",
      "titulo": "Regimento Interno da Câmara Municipal de Guarulhos (Consolidado)",
      "url": "https://www.guarulhos.sp.leg.br/files/regimento-interno-re090399-consolidada.pdf",
      "sha256": "3f00e0fb1599be3d4f5a435e93c00016467ae2349bf65f558b82a4bd718f0081"
    }
  ]
} as const;
