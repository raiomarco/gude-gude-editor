// Casos da bateria de imagem da F142 (roda dentro da página; o Node só lê pista e extras).
// F = os internos do editor (ver a sonda em imagem.mjs). Os nomes dos quadros começam com o momento: durante | soltou | estavel.

// o roteiro original: 3 peças do meio, perto e com a pista toda (4 movimentos em px de tela)
async function roteiro(F) {
  const b = F.rascunho.blocos, ids = F.__escolher(b, Math.min(3, b.length - 2));
  for (const vista of ["perto", "tudo"]) {
    const [mx, my] = F.centro(ids[0]);
    if (vista === "tudo") F.tudo(); else F.camera(mx, my, 0.45);
    const p = F.pegar(ids), z = F.zoom();
    for (const [k, [dx, dy]] of [[30, -20], [90, 40], [-60, 70], [140, -90]].entries()) { p.mover(dx / z, dy / z); await F.foto(`durante ${vista}${k}`, k === 2 ? 130 : 17); }
    p.soltar(); await F.foto(`soltou ${vista}`); await F.foto(`estavel ${vista}`, 400);
  }
}

// arrasta a peça pelos centros dados (coordenadas do mundo)
async function passear(F, id, alvos, nome, { marcados, tema } = {}) {
  const [cx, cy] = F.centro(id), p = F.pegar([id]);
  if (marcados) F.marcar(marcados);
  for (const [k, [x, y]] of alvos.entries()) {
    p.mover(x - cx, y - cy);
    await F.foto(`durante ${nome}${k}`, k === 2 ? 130 : 17);
    if (tema && k === 3) { F.tema(); await F.foto(`durante ${nome}${k} tema`); }
  }
  p.soltar(); await F.foto(`soltou ${nome}`); await F.foto(`estavel ${nome}`, 400); await F.foto(`estavel ${nome} 2`, 400);
}

// canhões 6 e 10 parados (voos se cruzam perto de 4190,0); a peça 100 vem de cima e corta os voos, o cano e o canal
const VOO = [[4250, -900], [4190, -300], [4190, 0], [3900, -480], [3620, -800], [3100, -600], [4650, 450], [4200, -60]];
async function corta(F) {
  for (const [vista, x, y, z] of [["medio", 4000, -300, 0.28], ["perto", 3900, -450, 0.6]]) {
    F.camera(x, y, z);
    // (canhões escolhidos: faixas de voo fortes e choques à vista; a peça que anda continua sendo só a 100)
    await passear(F, 100, VOO, `${vista} escolhidos`, { marcados: [100, 6, 10], tema: true });
    F.desfazer(); await F.foto(`soltou ${vista} desfeito`); await F.foto(`estavel ${vista} desfeito`, 400);
    await passear(F, 100, VOO.slice(0, 5), `${vista} sem canhão escolhido`);
    F.desfazer(); await F.foto(`estavel ${vista} desfeito 2`, 400);
  }
}

// a alça de giro, em graus em volta do centro dela
async function gira(F, graus, nome) {
  const a = F.alca("giro"), [cx, cy] = a.centro, r = Math.hypot(a.p[0] - cx, a.p[1] - cy), t0 = Math.atan2(a.p[1] - cy, a.p[0] - cx);
  for (const [k, g] of graus.entries()) { const t = t0 + (g * Math.PI) / 180; a.ate(cx + r * Math.cos(t), cy + r * Math.sin(t)); await F.foto(`durante ${nome}${k}`, k === 2 ? 130 : 17); }
  a.soltar(); await F.foto(`soltou ${nome}`); await F.foto(`estavel ${nome}`, 400);
}
// a alça do canto, para fora (+) e para dentro (−)
async function estica(F, passos, nome) {
  const a = F.alca("canto", 2);
  for (const [k, d] of passos.entries()) { a.ate(a.p[0] + a.dir[0] * d, a.p[1] + a.dir[1] * d); await F.foto(`durante ${nome}${k}`, k === 2 ? 130 : 17); }
  a.soltar(); await F.foto(`soltou ${nome}`); await F.foto(`estavel ${nome}`, 400);
}
async function alcas(F) {
  F.camera(3500, -350, 0.3);
  F.marcar([4]); await gira(F, [8, 20, 40, -25, -10], "giro reta vizinha");
  F.marcar([4]); await estica(F, [80, 200, -90, 260], "estica reta vizinha");
  F.marcar([6]); await estica(F, [120, 300, -200, -60], "estica vão do canhão");
  F.marcar([4, 6, 10]);
  for (const [k, v] of [200, 240, 320].entries()) { F.barra(4, "corredor", v, true); await F.foto(`durante barra largura${k}`); }
  F.barra(4, "corredor", 320, false); await F.foto("soltou barra largura"); await F.foto("estavel barra largura", 400);
  F.marcar([8]); F.girar(45); await F.foto("soltou girar botão"); await F.foto("estavel girar botão", 400);
  await passear(F, 100, VOO.slice(0, 5), "depois das alças", { marcados: [100, 6, 10], tema: true });
}

// só o ângulo muda (CAIXA: o centro é a origem); o turbo gira fora da origem
async function soltos(F) {
  F.camera(3950, -250, 0.7);
  F.marcar([101]); await gira(F, [15, 30, 45, 70, 100], "giro caixa");
  F.marcar([102]); await gira(F, [15, 45, 90], "giro turbo");
  F.marcar([101]); await gira(F, [-20, -45], "giro caixa outra vez");
  await passear(F, 100, VOO.slice(0, 5), "depois dos soltos", { marcados: [100, 6, 10] });
}

async function grupo20(F) {
  const b = F.rascunho.blocos, ids = F.__escolher(b, 20);
  if (ids.length !== 20) throw new Error("grupo sem 20: " + ids.length);
  for (const vista of ["perto", "tudo"]) {
    const [mx, my] = F.centro(ids[0]);
    if (vista === "tudo") F.tudo(); else F.camera(mx, my, 0.35);
    const p = F.pegar(ids), z = F.zoom();
    for (const [k, [dx, dy]] of [[60, -40], [180, 80], [-120, 140], [280, -180], [40, 30]].entries()) {
      p.mover(dx / z, dy / z); await F.foto(`durante ${vista}${k}`, k === 2 ? 130 : 17);
      if (k === 3) { F.tema(); await F.foto(`durante ${vista}${k} tema`); }
    }
    p.soltar(); await F.foto(`soltou ${vista}`); await F.foto(`estavel ${vista}`, 400);
    F.desfazer(); await F.foto(`soltou ${vista} desfeito`); await F.foto(`estavel ${vista} desfeito`, 400);
  }
}

async function desfaz(F) {
  F.camera(3800, -400, 0.3);
  const [cx, cy] = F.centro(100);
  let p = F.pegar([100]); F.marcar([100, 6, 10]);
  for (const [k, [x, y]] of VOO.slice(0, 4).entries()) { p.mover(x - cx, y - cy); await F.foto(`durante antes${k}`); }
  p.soltar(); F.desfazer();   // (desfazer logo depois de soltar, sem quadro no meio)
  await F.foto("soltou e desfez"); await F.foto("estavel desfeito", 400);
  p = F.pegar([100]); p.mover(VOO[1][0] - cx, VOO[1][1] - cy); await F.foto("durante para ter histórico"); p.soltar();
  const [ex, ey] = F.centro(100);
  p = F.pegar([100]); F.marcar([100, 6, 10]);
  for (const [k, [x, y]] of VOO.slice(0, 3).entries()) { p.mover(x - ex, y - ey); await F.foto(`durante de novo${k}`, k === 2 ? 130 : 17); }
  F.desfazer(); await F.foto("durante desfazer no meio");   // (Ctrl+Z com o botão apertado)
  for (const [k, [x, y]] of VOO.slice(3, 6).entries()) { p.mover(x - ex, y - ey); await F.foto(`durante depois do desfazer${k}`); }
  p.soltar(); await F.foto("soltou de novo"); await F.foto("estavel de novo", 400);
  F.desfazer(); await F.foto("soltou desfeito de novo");
  await passear(F, 4, [[2500, -700], [2700, -450], [2450, -300]], "vizinha do canhão", { marcados: [4, 6, 10] });
}

async function testar(F) {
  F.camera(3500, -600, 0.25);
  await passear(F, 100, [[3900, -900], [3500, -1100], [3000, -1500]], "antes do Testar", { marcados: [100, 6, 10] });
  F.testarEVoltar(); await F.foto("soltou voltou do Testar"); await F.foto("estavel voltou do Testar", 400);
  await passear(F, 100, [[2800, -1600], [3300, -1100], [4190, -300], [4190, 0]], "depois do Testar", { marcados: [100, 6, 10], tema: true });
}

// arrasto num eixo só (só x muda, depois só y): pega quem confere uma coordenada e esquece a outra
async function eixo(F) {
  F.camera(4000, -700, 0.3);
  for (const [nome, passos] of [["horizontal", [[-200, 0], [-600, 0], [200, 0], [-300, 0]]], ["vertical", [[0, 300], [0, 900], [0, 1400], [0, 600]]]]) {
    const [cx, cy] = F.centro(100);
    await passear(F, 100, passos.map(([dx, dy]) => [cx + dx, cy + dy]), nome, { marcados: [100, 6, 10] });
  }
}

const extra = (tipo, x, y, params) => ({ id: 100, tipo, x, y, params: { giro: 0, ...params } });
const parede = extra("reta", 3900, -1400, { comprimento: 700, corredor: 320 });
export const CASOS = {
  "roteiro-tudo-caro": { pista: "tudo-caro", rodar: roteiro },
  "roteiro-cima4": { pista: "cima4", rodar: roteiro },
  "roteiro-canhoes-198": { pista: "canhoes-198", rodar: roteiro },
  "roteiro-botao-e-porta": { pista: "botao-e-porta", rodar: roteiro },
  "roteiro-portal-e-encontro": { pista: "portal-e-encontro", rodar: roteiro },
  "canhao-parede": { pista: "canhoes-cruzados", extras: [parede], rodar: corta },
  "canhao-piso": { pista: "canhoes-cruzados", extras: [extra("salao_pinos", 3000, -1700, {})], rodar: corta },
  "canhao-alcas": { pista: "canhoes-cruzados", extras: [parede], rodar: alcas },
  "gira-soltos": { pista: "canhoes-cruzados", extras: [parede, { id: 101, tipo: "caixa", x: 4190, y: 0, params: { giro: 0 } }, { id: 102, tipo: "turbo_solto", x: 3850, y: -480, params: { giro: 0 } }], rodar: soltos },
  "grupo-20": { pista: "tudo-caro", rodar: grupo20 },
  "desfazer": { pista: "canhoes-cruzados", extras: [parede], rodar: desfaz },
  "testar-e-voltar": { pista: "canhoes-cruzados", extras: [parede], rodar: testar },
  "um-eixo": { pista: "canhoes-cruzados", extras: [parede], rodar: eixo },
};
