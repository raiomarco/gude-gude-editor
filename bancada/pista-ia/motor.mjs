import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AUTOR,
  RAIZ,
  carregarMotor,
  mesmaPista,
  definir,
  montarECodificar,
  resumirCorridas,
  simularCorrida,
} from "../pistas-live/gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));

export function erroClaro(msg) {
  return { erro: msg };
}

function tamanhoDaPista(pista) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const b of pista?.blocos || []) {
    const c = b.caixa;
    if (!c) continue;
    x1 = Math.min(x1, c.x1); y1 = Math.min(y1, c.y1);
    x2 = Math.max(x2, c.x2); y2 = Math.max(y2, c.y2);
  }
  if (!Number.isFinite(x1)) return { largura: 0, altura: 0 };
  return {
    largura: Math.round(x2 - x1),
    altura: Math.round(y2 - y1),
  };
}

function textoDeLista(itens) {
  return (itens || []).map((e) => (typeof e === "string" ? e : e.texto)).filter(Boolean);
}

export async function listarBlocos() {
  const { blocos } = await carregarMotor(RAIZ);
  const tipos = [];
  for (const [id, def] of Object.entries(blocos.BLOCOS)) {
    if (def.oculto) continue;
    const parametros = [];
    for (const c of def.params || []) {
      if (c.fixo || c.botao) continue;
      if (c.opcoes) {
        parametros.push({
          id: c.id,
          rotulo: c.rotulo,
          opcoes: c.opcoes.map(([v, rot]) => ({ valor: v, rotulo: rot })),
          padrao: c.padrao,
        });
      } else {
        const p = {
          id: c.id,
          rotulo: c.rotulo,
          min: c.min,
          max: c.max,
          padrao: c.padrao,
          unidade: c.unidade || null,
        };
        if (c.degraus) {
          if (c.valores) p.valores = c.valores;
          else {
            p.passo = c.passo;
            p.inicio = c.inicio;
            p.ultimo = c.ultimo;
          }
        } else if (c.passo != null) {
          p.passo = c.passo;
        }
        parametros.push(p);
      }
    }
    tipos.push({
      tipo: id,
      nome: def.nome,
      grupo: def.grupo,
      descricao: def.descricao,
      parametros,
    });
  }
  tipos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { blocos: tipos };
}

export async function montar(entrada) {
  if (!entrada || typeof entrada !== "object") return erroClaro("Envie um objeto com pecas ou blocos.");
  const receita = entrada.pecas
    ? { nome: entrada.nome || "Pista", tema: entrada.tema || "classico", jogo: entrada.jogo, pecas: entrada.pecas }
    : entrada.blocos
      ? entrada
      : null;
  if (!receita) return erroClaro("Falta a lista: use pecas (sequência) ou blocos (montagem livre).");
  if (Array.isArray(receita.pecas) && receita.pecas.length === 0) {
    return erroClaro("A lista de peças está vazia.");
  }
  if (Array.isArray(receita.blocos) && receita.blocos.length === 0) {
    return erroClaro("A lista de blocos está vazia.");
  }
  try {
    const { blocos } = await carregarMotor(RAIZ);
    const definicao = await definir(receita, blocos);
    const analise = blocos.montarPista(definicao, {
      quantas: 1000,
      campo: blocos.TAMANHO_DO_CAMPO,
    });
    return {
      ok: analise.ok,
      erros: textoDeLista(analise.erros),
      avisos: textoDeLista(analise.avisos),
      pecas: definicao.blocos.length,
      tamanho: tamanhoDaPista(analise.pista),
    };
  } catch (e) {
    return erroClaro(e.message || String(e));
  }
}

async function pistaDeEntrada(entrada) {
  if (entrada.codigo != null) {
    const texto = String(entrada.codigo).trim();
    if (!texto) return { err: "Código vazio." };
    const { codigo, blocos } = await carregarMotor(RAIZ);
    try {
      const lido = codigo.lerPista(texto);
      const analise = blocos.montarPista(lido.pista, {
        quantas: 1000,
        campo: blocos.TAMANHO_DO_CAMPO,
      });
      if (!analise.ok) {
        return { err: `Código lido, mas a pista não monta: ${textoDeLista(analise.erros).join(" ")}` };
      }
      return { pista: analise.pista, definicao: lido.pista };
    } catch (e) {
      return { err: e.message || String(e) };
    }
  }
  if (entrada.pista != null) {
    const { blocos } = await carregarMotor(RAIZ);
    if (!entrada.pista.pecas && !entrada.pista.blocos) return { err: "A pista precisa de pecas (sequência) ou blocos (montagem livre)." };
    const definicao = await definir(entrada.pista, blocos);
    const analise = blocos.montarPista(definicao, {
      quantas: 1000,
      campo: blocos.TAMANHO_DO_CAMPO,
    });
    if (!analise.ok) {
      return { err: `Pista inválida: ${textoDeLista(analise.erros).join(" ")}` };
    }
    return { pista: analise.pista, definicao };
  }
  return { err: "Informe pista (pecas ou blocos) ou codigo." };
}

export async function simular(entrada) {
  if (!entrada || typeof entrada !== "object") return erroClaro("Envie um objeto com pista ou codigo.");
  let bolinhas = Number(entrada.bolinhas ?? 200);
  if (!Number.isFinite(bolinhas) || bolinhas < 1) return erroClaro("bolinhas precisa ser um número positivo.");
  if (bolinhas > 1000) return erroClaro("No máximo 1.000 bolinhas por chamada.");
  bolinhas = Math.round(bolinhas);
  let sementes = entrada.sementes;
  if (sementes == null) sementes = [1];
  if (!Array.isArray(sementes)) return erroClaro("sementes precisa ser uma lista de números.");
  if (sementes.length === 0) return erroClaro("Informe ao menos uma semente.");
  if (sementes.length > 5) return erroClaro("No máximo 5 sementes por chamada.");
  for (const s of sementes) {
    if (!Number.isFinite(Number(s))) return erroClaro("Cada semente precisa ser um número.");
  }
  const base = await pistaDeEntrada(entrada);
  if (base.err) return erroClaro(base.err);
  try {
    const corridas = [];
    for (const s of sementes) {
      const r = await simularCorrida(base.pista, {
        quantas: bolinhas,
        semente: Number(s),
        tetoSegundos: 120,
        raiz: RAIZ,
      });
      corridas.push({
        semente: Number(s),
        chegaram: r.chegaram,
        quedas: r.cairam,
        presas: r.presas,
        tempoVencedora: r.tempoVencedora,
        tempoUltima: r.tempoUltima,
        tempoCorrida: r.tempoCorrida,
        trocasDeLider: r.trocasDeLider,
        liderNaLargada: r.liderNaLargada,
        liderAos5s: r.liderAos5s,
        vencedora: r.vencedora,
      });
    }
    const resumo = corridas.length > 1 ? resumirCorridas(
      corridas.map((c) => ({
        ...c,
        cairam: c.quedas,
        quantas: bolinhas,
        presaParaSempre: c.presas.length > 0,
        trocasDeLider: c.trocasDeLider,
      })),
    ) : null;
    return { bolinhas, corridas, resumo };
  } catch (e) {
    return erroClaro(e.message || String(e));
  }
}

export async function codigo(entrada) {
  if (!entrada || typeof entrada !== "object") return erroClaro("Envie codigo (texto) ou pista (pecas/blocos).");
  if (entrada.codigo != null) {
    const texto = String(entrada.codigo).trim();
    if (!texto) return erroClaro("Código vazio.");
    const { codigo: codMod } = await carregarMotor(RAIZ);
    try {
      const lido = codMod.lerPista(texto);
      // (blocos com posição: servem em `blocos`, não em `pecas`, que é a sequência)
      const blocos = lido.pista.blocos.map((b) => ({ id: b.id, tipo: b.tipo, x: b.x, y: b.y, espelhado: !!b.espelhado, params: b.params }));
      return {
        modo: "decodificar",
        nome: lido.pista.nome,
        autor: lido.autor ?? lido.pista.autor ?? null,
        tema: lido.pista.tema,
        jogo: lido.pista.jogo ?? null,
        blocos,
        quantidade: blocos.length,
      };
    } catch (e) {
      return erroClaro(e.message || String(e));
    }
  }
  const receita = entrada.pista ?? entrada;
  if (!receita.pecas && !receita.blocos) return erroClaro("Para gerar, envie pista com pecas ou blocos.");
  if (!receita.tema) receita.tema = "classico";
  try {
    const r = await montarECodificar(receita, { autor: receita.autor || AUTOR, raiz: RAIZ });
    if (!r.codigo) {
      const msgs = [...textoDeLista(r.erros), ...textoDeLista(r.avisosDeEncaixe)];
      if (r.erroCodigo) msgs.push(r.erroCodigo);
      return erroClaro(msgs.length ? msgs.join(" ") : "Não foi possível gerar o código.");
    }
    return {
      modo: "gerar",
      codigo: r.codigo,
      conferenciaOk: r.voltaIgual,
      pecas: r.pecas,
      tamanho: r.codigo.length,
    };
  } catch (e) {
    return erroClaro(e.message || String(e));
  }
}

export async function provarSerpente() {
  const caminho = join(AQUI, "../pistas-live/rodada2/codigos/serpente.txt");
  const texto = readFileSync(caminho, "utf8").trim();
  const a = await codigo({ codigo: texto });
  if (a.erro) return { ok: false, etapa: "ler", detalhe: a.erro };
  const b = await codigo({ pista: { nome: a.nome, autor: a.autor, tema: a.tema, jogo: a.jogo, blocos: a.blocos } });
  if (b.erro) return { ok: false, etapa: "gerar", detalhe: b.erro };
  const igual = b.codigo === texto;
  const { codigo: codMod } = await carregarMotor(RAIZ);
  const volta = codMod.lerPista(b.codigo);
  const { blocos } = await carregarMotor(RAIZ);
  const defA = { nome: a.nome, tema: a.tema, modo: "cima", blocos: a.blocos };
  const defB = volta.pista;
  const mesmo = mesmaPista(defA, defB);
  return { ok: b.conferenciaOk && mesmo && igual, mesmoCodigo: igual, conferenciaOk: b.conferenciaOk, mesmaPista: mesmo };
}