import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const ler = arquivo => execFileSync("git", ["show", "5595e94:" + arquivo], { encoding: "utf8" });
const antigoWorker = ler("teste-worker.js");
const antigaPagina = ler("teste-no-worker.js");

function entre(texto, inicio, fim) {
  const de = texto.indexOf(inicio);
  const ate = texto.indexOf(fim, de);
  assert(de >= 0 && ate > de, inicio);
  return texto.slice(de, ate);
}

function trocar(texto, antes, depois) {
  assert(texto.includes(antes), antes);
  return texto.replace(antes, () => depois);
}

// O Testar não oferece cortes. Só os servidores das provas montam este
// acionador de cortes, com o estado dinâmico da referência pré-limpeza.
// O caminho de largada da candidata e todo o código de desenho seguem intactos.
export function injetarCortes(arquivo, codigo) {
  if (arquivo === "teste-worker.js") {
    codigo = trocar(codigo, "criarSimulacao, DURACAO", "criarSimulacao, derrubarBlocos, DURACAO");
    codigo = trocar(codigo, "pedido, revisao;", "pedido, revisao, acoes;");
    codigo = trocar(codigo, 'function retrato(acao, enviarGrade = false)', 'function retrato(acao, enviarGrade = false, cortou = false)');
    codigo = trocar(codigo, "  postMessage({\n    acao,", entre(antigoWorker, "  const queda = cortou", "  postMessage({") + "  postMessage({\n    acao,");
    codigo = trocar(codigo, "pedacos, totalDeChoques,", "pedacos, totalDeChoques, ...queda,");
    codigo = trocar(codigo, "self.onmessage =", entre(antigoWorker, "function aplicarAcao", "self.onmessage") + "self.onmessage =");
    codigo = trocar(codigo, "      revisao = 0;", "      revisao = 0;\n      acoes = [];");
    codigo = trocar(codigo, "      largar(sim);\n      retrato", "      largar(sim);\n      acoes.push({ acao: m.acao, passo: sim.passos });\n      retrato");
    codigo = trocar(codigo, '    } else if (m.acao === "assinatura"', `    } else if (m.acao === "corte" && sim) {
      const recuou = sim.passos > m.passo;
      if (recuou) voltarAoPasso(m.passo);
      revisao = m.revisao;
      acoes.push({ acao: m.acao, ids: m.ids, passo: m.passo });
      aplicarAcao(m);
      Object.assign(enviados, m.enviados);
      retrato("acao", true, true);
    } else if (m.acao === "assinatura"`);
  } else if (arquivo === "teste-no-worker.js") {
    codigo = trocar(codigo, '  if (m.acao === "pronto")', entre(antigaPagina, "  if (m.blocosCaidos)", '  if (m.acao === "pronto")') + '  if (m.acao === "pronto")');
    codigo = trocar(codigo, "    esperarAcao()", entre(antigaPagina, "    derrubarBlocos(ids)", "    esperarAcao()") + "    esperarAcao()");
    codigo = trocar(codigo, "  function receber(m)", entre(antigaPagina, "  function mudar(", "  function receber(m)") + "  function receber(m)");
  }
  return codigo;
}
