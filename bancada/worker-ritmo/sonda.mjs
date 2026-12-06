// Instrumentação servida só com F54_SONDA=1. As tomadas oficiais não a usam.
export function instrumentarRitmo(arquivo, codigo, gancho) {
  if (arquivo === "externo.js") {
    codigo = codigo.replaceAll(
      "teste.acumulado = Math.min(teste.acumulado + dt, PASSO * 4);",
      `const sonda = window.f54 && {
        agora, atrasoRAF: performance.now() - agora, passos: sim.passos,
        dt, lenta: !!teste.lenta, pausado: !!teste.pausado,
        teto: Math.max(0, teste.acumulado + dt - PASSO * 4),
        esperas: [], orcamento: 0,
      };
      teste.acumulado = Math.min(teste.acumulado + dt, PASSO * 4);`);
    codigo = codigo.replaceAll(
      "if (performance.now() - inicio > 25) { teste.acumulado = 0; break; }",
      `if (performance.now() - inicio > 25) {
        if (sonda) sonda.orcamento = teste.acumulado;
        teste.acumulado = 0;
        break;
      }`);
    codigo = codigo.replaceAll(
      "medirLentidao(performance.now() - inicio);",
      `const custo = performance.now() - inicio;
      if (sonda) {
        sonda.custo = custo;
        sonda.fim = sim.passos;
        sonda.fracao = teste.acumulado / PASSO;
        window.f54.quadros.push(sonda);
      }
      medirLentidao(custo);`);
    if (codigo.includes("inicioDoOrcamento")) {
      codigo = codigo.replace(
        "if (!await espera || teste.sim !== sim) return;",
        `const antes = sonda && performance.now();
      if (!await espera || teste.sim !== sim) return;
      if (sonda) sonda.esperas.push({ passo: sim.passos, ms: performance.now() - antes });`);
      return codigo.replace("if (custo > 25) { teste.acumulado = 0; break; }",
        "if (custo > 25) { if (sonda) sonda.orcamento = teste.acumulado; teste.acumulado = 0; break; }");
    }
    return codigo.replace(
      "if (espera && !await espera) return;",
      `if (espera) {
        const antes = sonda && performance.now();
        if (!await espera) return;
        if (sonda) sonda.esperas.push({ passo: sim.passos, ms: performance.now() - antes });
      }`);
  }
  if (arquivo === "desenho.js") {
    codigo = gancho(codigo, /export function desenharQuadro\(/, `export function desenharQuadro(...args) {
  const inicio = performance.now();
  try { return desenharQuadroMedido(...args); }
  finally {
    window.f54Desenhos?.push({ tipo: "quadro", inicio, agora: args[8], ms: performance.now() - inicio });
  }
}
function desenharQuadroMedido(`);
    return gancho(codigo, /  d\.preparar\(\);/, `  const inicio = performance.now();
$&
  window.f54Desenhos?.push({ tipo: "preparar", inicio, ms: performance.now() - inicio });`);
  }
  if (arquivo === "teste-worker.js") {
    codigo = gancho(codigo, /function retrato\(acao, enviarGrade = false, cortou = false\)/,
      "function retrato(acao, enviarGrade = false, cortou = false, fisicaMs, idaMs)");
    codigo = gancho(codigo, /numeros, extras, eventos, pedacos,/, "$& fisicaMs, idaMs, enviado: performance.timeOrigin + performance.now(),");
    codigo = gancho(codigo, /while \(sim\.passos < m\.ate\) \{/,
      "const idaMs = performance.timeOrigin + performance.now() - m.pedidoEm;\n      $&");
    return gancho(codigo, /passo\(sim\);\n        retrato\("passo"\);/,
      'const t0 = performance.now();\n        passo(sim);\n        retrato("passo", false, false, performance.now() - t0, idaMs);');
  }
  if (arquivo === "teste-no-worker.js") {
    codigo = gancho(codigo, /postMessage\(\{ acao: "produzir", rodada, revisao, ate \}\)/,
      'postMessage({ acao: "produzir", rodada, revisao, ate, pedidoEm: performance.timeOrigin + performance.now() })');
    codigo = gancho(codigo, /if \(fechou\) return Promise\.resolve\(false\);\n      pedir\(alvo\);/,
      `if (window.f54) window.f54.fila.push({ alvo, pedidoAte, fila: fila.size });
      $&`);
    return gancho(codigo, /if \(faltaPasso\?\.alvo === m\.passos\) \{/,
      `if (window.f54) window.f54.mensagens.push({
        passo: m.passos, folga: m.passos - sim.passos, espera: !!faltaPasso,
        fisicaMs: m.fisicaMs, idaMs: m.idaMs, entregaMs: performance.timeOrigin + performance.now() - m.enviado,
      });
      $&`);
  }
  return codigo;
}

function descrever(valores) {
  valores.sort((a, b) => a - b);
  const n = valores.length;
  return { n, total: valores.reduce((a, b) => a + b, 0),
    p50: valores[Math.ceil(n / 2) - 1], p95: valores[Math.ceil(n * 0.95) - 1], max: valores.at(-1) };
}

export function resumirSonda({ quadros, mensagens, fila, ...tempos }) {
  const esperas = quadros.flatMap(q => q.esperas);
  const relevantes = quadros.filter(q => q.esperas.length || q.orcamento || q.teto);
  return {
    ...tempos,
    quadros: quadros.length,
    pausados: quadros.filter(q => q.pausado).length,
    lentos: quadros.filter(q => q.lenta).length,
    tetoMs: descrever(quadros.map(q => q.teto * 1000).filter(ms => ms > 0.01)),
    orcamentoMs: descrever(quadros.map(q => q.orcamento * 1000).filter(ms => ms > 0.01)),
    quadrosAcima25ms: quadros.filter(q => q.custo > 25).length,
    esperaMs: descrever(esperas.map(e => e.ms)),
    fisicaMs: descrever(mensagens.map(m => m.fisicaMs)),
    idaMs: descrever(mensagens.map(m => m.idaMs)),
    entregaMs: descrever(mensagens.map(m => m.entregaMs)),
    entregaEnquantoEsperaMs: descrever(mensagens.filter(m => m.espera).map(m => m.entregaMs)),
    folga: descrever(mensagens.map(m => m.folga)),
    relevantes: relevantes.map(q => ({
      ...q, desdePrimeiro: q.agora - quadros[0].agora,
      esperas: q.esperas.map(e => ({ ...fila.find(f => f.alvo === e.passo), ...mensagens.find(m => m.passo === e.passo), ...e })),
    })),
  };
}
