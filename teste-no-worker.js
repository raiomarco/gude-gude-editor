// TESTE no worker (03/12): remontar a parte da simulação que o desenho lê.
// O Worker transfere os buffers sem copiar. Cada bolinha continua sendo o mesmo
// objeto aqui, inclusive a que já cruzou a linha de chegada.
const JANELA_DE_PASSOS = 8;
const LISTAS = ["chegaram", "sairam", "quedas", "mortes", "saltos", "toquesNoPino", "choques"];

export function aplicarRetrato(sim, m) {
  for (const k of ["passos", "tempo", "tempoDaLargada", "largou", "porteira", "pedacos", "totalDeChoques"]) sim[k] = m[k];
  const { numeros, extras, eventos } = m;
  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;
  if (m.blocosCaidos) {
    sim.blocosCaidos = m.blocosCaidos;
    for (const k of ["rotores", "caixas", "bumpers"]) {
      sim[k].forEach((peca, i) => { peca.caiu = m.pecasCaidas[k][i]; });
    }
  }
  if (m.acao === "pronto") {
    const quantas = (numeros.length - 2 * sim.rotores.length - sim.caixas.length - sim.bumpers.length) / 7;
    sim.bolinhas = Array.from({ length: quantas }, (_, id) => ({
      id, skin: 1 + (id % 5), corpo: { v: null, linvel() { return this.v; } }, x: 0, y: 0, g: 0, ax: 0, ay: 0, ag: 0,
      viva: true, chegou: false, voo: null, tubo: null, quique: null, saiuDoCano: undefined, chegada: null, tempo: null,
    }));
  }
  let i = 0;
  for (const b of sim.bolinhas) {
    b.x = numeros[i++]; b.y = numeros[i++]; b.g = numeros[i++];
    b.ax = numeros[i++]; b.ay = numeros[i++]; b.ag = numeros[i++];
    const estado = numeros[i++]; b.viva = estado === 1; b.chegou = estado === 2;
    b.voo = b.tubo = b.quique = null; b.saiuDoCano = undefined;
  }
  for (const r of sim.rotores) { r.angulo = numeros[i++]; r.anterior = numeros[i++]; }
  for (const c of sim.caixas) { const p = numeros[i++]; c.quebrou = Number.isNaN(p) ? null : p; }
  for (const u of sim.bumpers) u.batida = numeros[i++];
  for (const { id, voo: vooDoRetrato, tubo: tuboDoRetrato, quique, saiuDoCano, v } of extras) {
    const b = sim.bolinhas[id];
    // (o clarão do canhão compara por identidade com a peça da pista)
    if (vooDoRetrato) {
      const voo = { ...vooDoRetrato };
      voo.canhao = sim.pista.canhoes[voo.canhao] ?? null;
      if (voo.portal !== undefined) voo.portal = sim.pista.saidasDePortal[voo.portal];
      if (voo.azul !== undefined) voo.azul = sim.pista.portais[voo.azul];
      b.voo = voo;
    }
    b.corpo.v = v;
    if (tuboDoRetrato) b.tubo = { ...tuboDoRetrato, funil: sim.pista.funis[tuboDoRetrato.funil] };
    b.quique = quique; b.saiuDoCano = saiuDoCano;
  }
  for (const { id, chegada, tempo } of eventos.chegaram || []) {
    const b = sim.bolinhas[id];
    b.chegada = chegada; b.tempo = tempo; sim.chegaram.push(b);
  }
  for (const id of eventos.sairam || []) sim.sairam.push(sim.bolinhas[id]);
  for (const k of LISTAS.slice(2)) {
    if (eventos[k]) sim[k].push(...eventos[k]);
  }
}

export function criarRetratoDoTeste(pista) {
  return {
    pista, bolinhas: [], ...Object.fromEntries(LISTAS.map(k => [k, []])),
    rotores: (pista.rotores || []).map((r) => ({ ...r })),
    caixas: (pista.caixas || []).map(() => ({ quebrou: null })),
    bumpers: (pista.bumpers || []).map(() => ({ batida: 0 })),
  };
}

let sessao;
function abrirSessao() {
  const worker = new Worker(new URL("./teste-worker.js", import.meta.url), { type: "module" });
  const estado = { worker, rodada: 0, atual: null, pista: null, grade: undefined };
  function falhou(mensagem) {
    worker.terminate();
    if (sessao === estado) sessao = null;
    const atual = estado.atual;
    estado.atual = null;
    atual?.falhou(mensagem);
  }
  estado.falhou = falhou;
  worker.addEventListener("error", (e) => { e.preventDefault(); falhou(e.message); });
  worker.addEventListener("messageerror", () => falhou("O retrato do teste não abriu."));
  worker.addEventListener("message", ({ data: m }) => {
    const atual = estado.atual;
    if (!atual || m.rodada !== atual.rodada) return;
    if (m.acao === "falhou") { falhou(m.mensagem); return; }
    try { atual.receber(m); }
    catch (erro) { falhou(String(erro)); }
  });
  return estado;
}

export function abrirMotorDoTeste(pista, opcoes, aoFalhar, aoAplicarRetrato) {
  const estado = sessao ??= abrirSessao();
  const { worker } = estado, rodada = ++estado.rodada;
  const sim = criarRetratoDoTeste(pista);
  const fila = new Map();
  function consumir(m) {
    aplicarRetrato(sim, m);
    aoAplicarRetrato?.(m);
  }
  let revisao = 0, pedidoAte = 0, abriu = false, fechou = false;
  let faltaPasso, pendente;
  let resolver, rejeitar;
  const pronto = new Promise((ok, falha) => { resolver = ok; rejeitar = falha; });
  const motor = {
    sim, pronto,
    adiantar() {
      if (sim.largou) pedir(sim.passos + JANELA_DE_PASSOS);
    },
    avancar() {
      const alvo = sim.passos + 1;
      const m = fila.get(alvo);
      if (m) {
        consumir(m);
        fila.delete(alvo);
        return null;
      }
      if (fechou) return Promise.resolve(false);
      pedir(alvo);
      return new Promise(ok => { faltaPasso = { alvo, ok }; });
    },
    largar() {
      if (!sim.largou) return mudar("largar");
    },
    derrubarBlocos(ids) {
      if (ids.size) return mudar("corte", [...ids]);
    },
    esperarAcao() {
      return pendente?.pronto;
    },
    fechar() {
      if (estado.atual?.rodada !== rodada) return;
      estado.atual = null;
      encerrar();
      resolver();
      worker.postMessage({ acao: "liberar", rodada });
    },
  };
  function encerrar() {
    fechou = true;
    fila.clear();
    faltaPasso?.ok(false);
    pendente?.ok(false);
  }
  function pedir(ate) {
    if (fechou || pendente || ate <= pedidoAte) return;
    pedidoAte = ate;
    worker.postMessage({ acao: "produzir", rodada, revisao, ate });
  }
  function mudar(acao, ids) {
    if (fechou) return Promise.resolve(false);
    if (pendente) return pendente.pronto.then(ok => ok && mudar(acao, ids));
    if (faltaPasso) throw new Error("A ação deve ficar entre dois quadros do Testar.");
    fila.clear();
    pedidoAte = sim.passos;
    const enviados = Object.fromEntries(LISTAS.map(k => [k, sim[k].length]));
    pendente = {};
    pendente.pronto = new Promise(ok => { pendente.ok = ok; });
    worker.postMessage({ acao, rodada, revisao: ++revisao, passo: sim.passos, ids, enviados });
    return pendente.pronto;
  }
  function receber(m) {
    if (m.revisao !== revisao) return;
    if (m.acao === "pronto") {
      if ("gradeDosPisos" in m) estado.grade = m.gradeDosPisos;
      m.gradeDosPisos = estado.grade;
      consumir(m);
      abriu = true;
      resolver();
    } else if (m.acao === "acao") {
      consumir(m);
      const { ok } = pendente;
      pendente = null;
      motor.adiantar();
      ok(true);
    } else if (m.acao === "passo") {
      if (faltaPasso?.alvo === m.passos) {
        consumir(m);
        const { ok } = faltaPasso;
        faltaPasso = null;
        ok(true);
      } else fila.set(m.passos, m);
    }
  }
  estado.atual = {
    rodada, receber,
    falhou(mensagem) {
      encerrar();
      if (abriu) aoFalhar();
      else rejeitar(new Error(mensagem));
    },
  };
  // A grade da pista montada é imutável na página. Uma queda recebe outra
  // grade no retrato da ação e não altera a grade de uma rodada nova.
  const mudou = estado.pista !== pista;
  try {
    worker.postMessage({ acao: "criar", rodada, ...(mudou && { pista }), opcoes, enviarGrade: mudou || estado.grade === undefined });
    if (mudou) estado.grade = undefined;
    estado.pista = pista;
  } catch (erro) { estado.falhou(String(erro)); }
  return motor;
}
