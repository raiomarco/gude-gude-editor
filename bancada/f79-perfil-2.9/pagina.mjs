export function relogio(fixo) {
  const semente = 123456789;
  Math.random = () => (semente - 100000000 + .25) / 4194967295;
  if (!fixo) return;
  let agora = 1000, id = 0;
  let fila = new Map();
  performance.now = () => agora;
  window.requestAnimationFrame = callback => {
    fila.set(++id, callback);
    return id;
  };
  window.cancelAnimationFrame = chave => fila.delete(chave);
  window.f69Quadro = async dt => {
    agora += dt;
    const atual = fila;
    fila = new Map();
    for (const callback of atual.values()) await callback(agora);
  };
}

export async function abrir({ pista, worker, dpr, espalhar, queda }) {
  await document.fonts.ready;
  const [B, F, Q, A] = await Promise.all([
    import("./blocos.js"), import("./fisica.js"),
    import("/apoio/queda/queda.mjs"), import("/apoio/queda/agendador.mjs"),
  ]);
  const definicao = B.PISTAS_OFICIAIS[pista] ??
    await fetch("/apoio/pistas-estresse/tudo-caro.json").then(r => r.json());
  const teste = window.testeDoEditor;
  const $ = id => document.getElementById(id);
  const f69 = window.f69;
  f69.F = F;
  f69.B = B;
  f69.gastoDosLadrilhos = 2;
  if (espalhar) f69.lugares = p => Q.lugaresEspalhados(F, p, 1000);
  teste.pausado = true;
  $("editor").hidden = true;
  $("teste-quantas").value = 1000;
  const erro = f69.aoTestar(definicao, () => {});
  if (erro) throw Error(erro);
  const inicio = Date.now();
  while (!teste.sim || $("teste-largar").disabled) {
    if (teste.erro || Date.now() - inicio > 90000) throw Error($("teste-situacao").textContent);
    await new Promise(ok => setTimeout(ok, 5));
  }
  document.querySelector('[data-modo="3d"]').click();
  f69.camera = (await import("/apoio/camera.mjs")).prepararCamera(teste.pista);
  if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== 1000 ||
      $("teste-tela").width !== innerWidth * dpr || teste.modo !== "3d") {
    throw Error(`Modo/bolinhas/DPR inesperado: worker=${Boolean(teste.motor)} n=${teste.sim.bolinhas.length} w=${$("teste-tela").width} modo=${teste.modo}`);
  }
  f69.verPistaToda();
  teste.pausado = true;
  teste.aceitouLento = true;
  const analise = f69.analise ?? B.montarPista(definicao, { quantas: 1000 });
  if (!analise.ok) throw Error("Sem agenda de quedas");
  const foco = f69.camera(teste.sim, teste.cam, 1000);
  const distancia = ({ foco: [x, y] }) => Math.hypot(x - foco.x, y - foco.y);
  f69.cortes = A.agendar(analise, B, F.PASSO).cortes
    .sort((a, b) => distancia(a) - distancia(b)).slice(0, 6)
    .map(({ id }, i) => ({ id, fim: 12 + i * 24 }));
  const hora = new Map();
  f69.registrarQueda = (sim, id) => hora.set(id, sim.passos * F.PASSO);
  f69.queda = sim => queda && sim.largou ? {
    caidos: sim.blocosCaidos, hora, agora: sim.passos * F.PASSO, tremendo: f69.tremendo ?? [],
  } : null;
  return { cam: { ...teste.cam }, pistas: teste.pista.blocos.length, paredes: teste.pista.paredes.length,
    n: teste.sim.bolinhas.length };
}

export async function janela({ ms, queda, worker, perfil }) {
  const teste = window.testeDoEditor;
  const f69 = window.f69;
  const nativo = performance.now.bind(performance);
  const quadros = [], cortes = [];
  let cortando;
  let proximo = 0;
  const esperar = async condicao => {
    const inicio = nativo();
    while (!condicao()) {
      if (teste.erro || nativo() - inicio > 30000) throw Error("O Testar não respondeu em janela");
      await new Promise(ok => setTimeout(ok, 5));
    }
  };
  document.getElementById("teste-largar").click();
  await esperar(() => teste.sim.largou);
  f69.acompanhar = true;
  await new Promise(requestAnimationFrame);
  await new Promise(ok => setTimeout(ok, 300));
  await new Promise(requestAnimationFrame);
  teste.acumulado = 0;
  teste.ultimo = nativo();
  if (window.f73Atlas) window.f73Atlas.length = 0;
  const inicio = nativo(), passos = teste.sim.passos;
  f69.quadro = (raf, sim) => {
    if (teste.modo !== "3d") throw Error("O Testar saiu do 3D");
    if (perfil && !quadros.length) console.timeStamp("f69-coletaInicio");
    const fim = nativo();
    quadros.push({ raf, fim, passo: sim.passos, cam: f69.camaraFinal });
    if (queda && proximo < 6 && sim.passos - passos >= f69.cortes[proximo].fim && !cortando) {
      const { id, fim: previsto } = f69.cortes[proximo++];
      const ids = new Set([id]);
      if (worker) {
        cortando = teste.motor.derrubarBlocos(ids).then(ok => {
          if (!ok || !sim.blocosCaidos.has(id)) throw Error("O corte foi perdido");
          f69.registrarQueda(sim, id);
          cortes.push({ id, previsto, passo: sim.passos });
        }).finally(() => { cortando = null; });
      } else {
        f69.F.derrubarBlocos(sim, ids);
        if (!sim.blocosCaidos.has(id)) throw Error("O corte foi perdido sem worker");
        f69.registrarQueda(sim, id);
        cortes.push({ id, previsto, passo: sim.passos });
      }
    }
  };
  teste.pausado = false;
  await new Promise(ok => setTimeout(ok, ms));
  await esperar(() => quadros.length >= 5 && (!queda || cortes.length >= 2));
  if (perfil) console.timeStamp("f69-coletaFim");
  const decorrido = nativo() - inicio;
  f69.quadro = null;
  await cortando;
  teste.pausado = true;
  const intervalos = quadros.slice(1).map(({ fim }, i) => fim - quadros[i].fim).sort((a, b) => a - b);
  return { ms: decorrido, quadros, cortes, fps: quadros.length * 1000 / decorrido,
    p95: intervalos[Math.ceil(intervalos.length * .95) - 1], passos: quadros.at(-1).passo - passos,
    pausou: Boolean(teste.pausouSozinho), erro: Boolean(teste.erro), atlas: window.f73Atlas };
}
