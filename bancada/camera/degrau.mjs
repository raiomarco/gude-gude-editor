// Marcas pontuais para atribuir o custo. Usa um relógio independente da prova RGBA.
function editar(fonte, nome, proxima, edicao) {
  const inicio = fonte.indexOf("function " + nome + "(");
  const fim = fonte.indexOf("\n" + proxima, inicio);
  if (inicio < 0 || fim < 0) throw new Error("Função da v2.0 ausente: " + nome);
  return fonte.slice(0, inicio) + edicao(fonte.slice(inicio, fim)) + fonte.slice(fim);
}

function trocar(fonte, de, para) {
  if (!fonte.includes(de)) throw new Error("Marca da v2.0 ausente: " + de);
  return fonte.replace(de, para);
}

export function marcarDegrau(fonte) {
  fonte = `const relogioDoDegrau = performance.now.bind(performance);
const perfilDoDegrau = window.perfilDoDegrau = [];
const anotarDegrau = (parte, t, ...dados) => perfilDoDegrau.push([parte, relogioDoDegrau() - t, ...dados]);
` + fonte;
  const medirFuncao = (nome, proxima, guarda = "true") => {
    fonte = editar(fonte, nome, proxima, s => {
      const inicio = s.indexOf(" {");
      const fim = s.lastIndexOf("\n}");
      return s.slice(0, inicio + 2) + `\n  const iniciouDegrau = relogioDoDegrau();\n  try {`
        + s.slice(inicio + 2, fim)
        + `\n  } finally { if (${guarda}) anotarDegrau("${nome}", iniciouDegrau); }` + s.slice(fim);
    });
  };
  medirFuncao("desenharLadrilhos", "// ---------- ATLAS", "true");
  medirFuncao("desenharRampa", "// ---------- Cores", "indices.length");
  medirFuncao("copiarLadrilho", "function desenharLadrilhos", "true");
  medirFuncao("desenharTurbos", "// ", "true");
  medirFuncao("atlasDasBolinhas", "// TURBO", "true");
  medirFuncao("tirarBlocoDoDesenho", "function ", "true");
  medirFuncao("desenharQuedaDosBlocos", "function copiarLadrilho", "true");
  fonte = editar(fonte, "desenharRampa", "// ---------- Cores", s => {
    const inicioDasPontas = s.includes("for (const [indicesDaLinha,")
      ? "  for (const [indicesDaLinha," : s.includes("for (const [gruposDaLinha,")
        ? "  for (const [gruposDaLinha," : "    for (const { chave, pedacos, soltas, caixa }";
    s = trocar(s, inicioDasPontas, `  anotarDegrau("rampa antes das pontas", iniciouDegrau, indices.length);
  const iniciouPontas = relogioDoDegrau();
${inicioDasPontas}`);
    const antesDoChao = s.indexOf("\n  // a camada no chão");
    const fimDasPontas = s.includes("const usarCache") ? s.lastIndexOf("    if (usarCache) {", antesDoChao) : antesDoChao;
    if (fimDasPontas < 0) throw new Error("Fim das pontas da rampa ausente");
    s = s.slice(0, fimDasPontas) + '\n  anotarDegrau("rampa pontas", iniciouPontas);\n' + s.slice(fimDasPontas);
    s = trocar(s, "  const m =", "  const iniciouMascara = relogioDoDegrau();\n  const m =");
    s = trocar(s, "  ctx.save();\n  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = \"multiply\";", `  anotarDegrau("rampa mascara", iniciouMascara);
  const iniciouMultiplicar = relogioDoDegrau();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "multiply";`);
    return s.slice(0, s.lastIndexOf("\n  } finally")) + '\n  anotarDegrau("rampa multiplicar", iniciouMultiplicar);'
      + s.slice(s.lastIndexOf("\n  } finally"));
  });
  fonte = editar(fonte, "desenharLadrilhos", "// ---------- ATLAS", s => {
    s = trocar(s, 'const [i1, i2, j1, j2] = faixa(k)', `anotarDegrau("inicio", iniciouDegrau, k, mexendo, novos, d.ladrilhos.size);
  const [i1, i2, j1, j2] = faixa(k)`);
    s = trocar(s, 'd.novosDoQuadro = novos;', `d.novosDoQuadro = novos;
  anotarDegrau("fim", iniciouDegrau, prontos.length, faltam.length / 2);`);
    return s;
  });
  fonte = editar(fonte, "ladrilho", "// ---------- QUEDA", s => {
    s = trocar(s, "const S = 2 ** k", "const iniciouDegrau = relogioDoDegrau();\n  const S = 2 ** k");
    s = trocar(s, "while (m.size >", 'const tamanhoAntes = m.size;\n  while (m.size >');
    const fim = s.lastIndexOf("return t;");
    return s.slice(0, fim) + 'anotarDegrau("ladrilho novo", iniciouDegrau, k, i, j, tamanhoAntes - m.size);\n  ' + s.slice(fim);
  });
  return fonte;
}

// Variações isoladas de rasterização para medir e comparar com a v2.0.
export function trocarRaster(fonte, raster) {
  if (raster === "ladrilho-e-rampa-cpu") {
    return trocarRaster(trocarRaster(fonte, "ladrilho-cpu"), "rampa-cpu");
  }
  if (raster === "ladrilho-cpu") {
    return editar(fonte, "ladrilho", "// ---------- QUEDA", s =>
      trocar(s, 'c.getContext("2d")', 'c.getContext("2d", { willReadFrequently: true })'));
  }
  if (raster === "rampa-cpu") {
    return editar(fonte, "desenharRampa", "// ---------- Cores", s =>
      s.replaceAll('getContext("2d")', 'getContext("2d", { willReadFrequently: W === 520 && H === 520 })'));
  }
  if (raster === "pontas-menores") {
    return editar(fonte, "desenharRampa", "// ---------- Cores", s => {
      s = trocar(s, "const camadaLimpa = () => {", "const camadaLimpa = (w, h2, x, y) => {");
      s = trocar(s, "camadaBranca(camadaDasPontas, W, H)", `camadaBranca(camadaDasPontas, larguraDaCamada(w), larguraDaCamada(h2))`);
      s = trocar(s, 'h.fillRect(0, 0, W, H);\n    h.setTransform(T);', `h.fillRect(0, 0, w, h2);
    h.setTransform(T.a, T.b, T.c, T.d, T.e - x, T.f - y);`);
      s = trocar(s, "const h = camadaLimpa();", "const h = camadaLimpa(direita - x, baixo - y, x, y);");
      return trocar(s, "g.drawImage(camadaDasPontas, x, y, w, altura, x, y, w, altura);",
        "g.drawImage(camadaDasPontas, 0, 0, w, altura, x, y, w, altura);");
    }).replace("function desenharRampa(", "const larguraDaCamada = n => Math.ceil(n / 64) * 64;\nfunction desenharRampa(");
  }
  if (raster === "limpar-pontas") {
    return editar(fonte, "desenharRampa", "// ---------- Cores", s => {
      s = trocar(s, "const camadaLimpa = () => {", "const camadaLimpa = (x, y, w, h2) => {");
      s = trocar(s, "h.fillRect(0, 0, W, H);", "h.fillRect(x, y, w, h2);");
      return trocar(s, "const h = camadaLimpa();", "const h = ladrilho ? camadaLimpa(x, y, direita - x, baixo - y) : camadaLimpa(0, 0, W, H);");
    });
  }
  if (["recorte-mascara", "recorte-copia", "rampa-menor"].includes(raster)) {
    return editar(fonte, "desenharRampa", "// ---------- Cores", s => {
      const origem = "  const W = ctx.canvas.width, H = ctx.canvas.height, T = ctx.getTransform();";
      const declaracao = raster === "rampa-menor" ? "let" : "const";
      s = trocar(s, origem, `  ${declaracao} W = ctx.canvas.width, H = ctx.canvas.height;
  const T = ctx.getTransform();
  // (03/12: a máscara só tem cobertura perto do piso e da beirada.
  // Na vista de longe, copia esse retângulo com uma folga de um pixel.)
  let xDaRampa = 0, yDaRampa = 0, wDaRampa = W, hDaRampa = H;
  if (ladrilho) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const piso of pisos) for (const [a, b] of piso) {
      x1 = Math.min(x1, a); y1 = Math.min(y1, b);
      x2 = Math.max(x2, a); y2 = Math.max(y2, b);
    }
    xDaRampa = Math.max(0, Math.floor((x1 - BEIRADA) * T.a + T.e) - 1);
    yDaRampa = Math.max(0, Math.floor((y1 - BEIRADA) * T.d + T.f) - 1);
    wDaRampa = Math.min(W, Math.ceil((x2 + BEIRADA) * T.a + T.e) + 1) - xDaRampa;
    hDaRampa = Math.min(H, Math.ceil((y2 + BEIRADA) * T.d + T.f) + 1) - yDaRampa;
    if (wDaRampa <= 0 || hDaRampa <= 0) return;
  }`);
      if (raster === "rampa-menor") {
        s = trocar(s, "if (wDaRampa <= 0 || hDaRampa <= 0) return;", `if (wDaRampa <= 0 || hDaRampa <= 0) return;
    W = Math.min(W, Math.ceil(wDaRampa / 64) * 64);
    H = Math.min(H, Math.ceil(hDaRampa / 64) * 64);
    T.e -= xDaRampa;
    T.f -= yDaRampa;`);
      }
      const marca = "  // a camada no chão";
      const xy = raster === "rampa-menor" ? "0, 0" : "xDaRampa, yDaRampa";
      const destDaMascara = raster === "rampa-menor" ? "0, 0" : "xDaRampa, yDaRampa";
      const segmento = s.slice(s.indexOf(marca))
        .replace(/(g|ctx)\.drawImage\(([^,]+), 0, 0\);/g,
          (inteiro, pincel, tela) => {
            if (pincel === "g" && raster === "recorte-copia") return inteiro;
            const destino = pincel === "g" ? destDaMascara : "xDaRampa, yDaRampa";
            const copia = `${pincel}.drawImage(${tela}, ${xy}, wDaRampa, hDaRampa, ${destino}, wDaRampa, hDaRampa);`;
            return `if (ladrilho) ${copia}\n  else ${inteiro}`;
          });
      return s.slice(0, s.indexOf(marca)) + segmento;
    });
  }
  if (raster === "ponta-over") {
    return editar(fonte, "desenharRampa", "// ---------- Cores", s =>
      trocar(s, 'for (const [lado, linhas, fechada] of emPedacos(gruposDaLinha)) desenharPedaco(h, lado, linhas, fechada);', `const pedacos = emPedacos(gruposDaLinha);
    for (const [lado, linhas, fechada] of pedacos) desenharPedaco(h, lado, linhas, fechada, pedacos.length === 1);`)
        .replace("const desenharPedaco = (g, lado, linhas, fechada)", "const desenharPedaco = (g, lado, linhas, fechada, isolado)")
        .replace('g.globalCompositeOperation = "darken";', 'g.globalCompositeOperation = isolado ? "source-over" : "darken";'));
  }
  throw new Error("Raster desconhecido: " + raster);
}
