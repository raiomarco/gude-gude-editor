// Consolida os arquivos JSON individuais das provas W186 em um único resumo.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const [, , pastaRes, saida] = process.argv;
if (!pastaRes || !saida) {
  console.error("uso: node bancada/w186/resumo.mjs <pasta-json> <saida-resumo.json>");
  process.exit(2);
}

const ler = (nome) => {
  const cam = `${pastaRes}/${nome}`;
  return existsSync(cam) ? JSON.parse(readFileSync(cam, "utf8")) : null;
};

const arquivos = {
  prova1_editor_cima1: ler("p1-ff-cima1.json"),
  prova1_editor_tudo_caro: ler("p1-ff-tc.json"),
  prova2_testar_cima1: ler("p2-ff-cima1.json"),
  prova2_testar_tudo_caro: ler("p2-ff-tc.json"),
  prova2_testar_cima4_corte: ler("p2-ff-cima4.json"),
  passo420_firefox_cima1: ler("p420-ff-cima1.json"),
  passo420_firefox_tudo_caro: ler("p420-ff-tc.json"),
  passo420_firefox_cima4_corte: ler("p420-ff-cima4.json"),
  passo420_chrome_cima1: ler("p420-cr-cima1.json"),
  passo420_chrome_tudo_caro: ler("p420-cr-tc.json"),
  passo420_chrome_cima4_corte: ler("p420-cr-cima4.json"),
  prova3_grade: ler("p3-ff.json"),
  prova4_worker_cima1: ler("p4-ff-cima1.json"),
  prova4_worker_tudo_caro: ler("p4-ff-tc.json"),
  prova4_worker_cima4_corte: ler("p4-ff-cima4.json"),
  prova4_worker_falhas: ler("p4-ff-falhas.json"),
  prova5_preload: ler("p5-ff.json"),
  prova6_contexto_cima1: ler("p6-ff-cima1.json"),
  prova6_contexto_tudo_caro: ler("p6-ff-tc.json"),
};

const resumo = {
  geradoEm: new Date().toISOString(),
  maquina: "surge (CachyOS Linux)",
  base: "d0b95eca",
  candidata: "d9377623",
  navegadores: {
    firefox: {
      versao: arquivos.prova1_editor_cima1?.versao || arquivos.prova5_preload?.versao || null,
      status: "executado",
    },
    webkit: {
      versao: "27.2 (playwright webkit v2395)",
      status: "bloqueado_libs_sistema",
      bibliotecasFaltantes: ["libicudata.so.74", "libicui18n.so.74", "libicuuc.so.74", "libxml2.so.2"],
      sistemaAtual: "CachyOS rolling (libicuuc.so.78, libxml2.so.16); sem instalar pacote do sistema conforme regra",
    },
    chromiumReferenciaPasso420: {
      versao: arquivos.passo420_chrome_cima1?.versao || null,
      status: arquivos.passo420_chrome_cima1 ? "executado" : "pendente",
    },
  },
  provas: arquivos,
};

writeFileSync(saida, JSON.stringify(resumo, null, 2) + "\n");
console.log("Resumo gravado em", saida);
