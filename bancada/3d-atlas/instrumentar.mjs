import assert from "node:assert/strict";

function antes(texto, ponto, linha) {
  assert(texto.includes(ponto), `Gancho ausente: ${ponto}`);
  return texto.replace(ponto, linha + "\n  " + ponto);
}

export function instrumentar(arquivo, texto, modo, sonda) {
  if (arquivo === "bolinhas.js" && process.env.F73_SKINS === "1") {
    texto += `
      for (let indice = 1; indice <= 5; indice++) {
        const amostra = document.createElement("canvas");
        amostra.width = amostra.height = 128;
        const g = amostra.getContext("2d");
        g.arc(64, 64, 63, 0, Math.PI * 2); g.clip();
        g.fillStyle = CORES[indice]; g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 128; i += 3) {
          g.fillStyle = i % 2 === 0 ? "#fff" : "#11111b";
          g.fillRect(i, 0, 1, 128);
        }
        adesivosDeImagem[indice] = amostra;
      }
    `;
  } else if (arquivo === "externo.js") {
    texto += "\nwindow.f69 = { aoTestar, verPistaToda };\n";
    texto = texto.replace("if (!podeTestar(analise))", "window.f69.analise = analise;\n    $&");
    const seguirCamera = "if (window.f69.acompanhar) ";
    if (texto.includes("function pintarQuadroDoTeste")) {
      texto = texto.replace("function pintarQuadroDoTeste(sim, agora, cam, modo) {",
        '$&\n  ' + seguirCamera + 'cam = window.f69.camaraFinal = window.f69.camera(sim, cam, agora);');
    } else if (texto.includes("const resto = teste.acumulado / PASSO;")) {
      texto = antes(texto, "const resto = teste.acumulado / PASSO;",
        seguirCamera + "teste.cam = window.f69.camaraFinal = window.f69.camera(sim, teste.cam, agora);");
    } else {
      texto = texto.replace("    medirLentidao(performance.now() - inicio);",
        '$&\n    ' + seguirCamera + 'teste.cam = window.f69.camaraFinal = window.f69.camera(sim, teste.cam, agora);');
    }
    texto = texto.replace(/(\s+)(desenharQuadro\(teste\.desenho, ctx, )/g,
      "$1teste.desenho.queda = window.f69.queda?.(sim) ?? null;$1$2");
    texto = texto.replace(/const lugares = (noCheckpoint\(\).*?);/g, "const lugares = window.f69.lugares?.(teste.pista) ?? ($1);");
    const placar = '$("teste-chegaram").textContent = sim.chegaram.length;';
    const fim = /^( +)\$\("teste-tempo"\)\.textContent = .+;$/m;
    assert.match(texto, fim);
    texto = texto.replace(fim, '$&\n$1window.f69.quadro?.(agora, sim, fracao);');
    if (process.env.F73_ALINHAR_WORKER_ANTIGO === "1" && texto.includes("teste.motor.fracao(resto")) {
      texto = texto.replace("function quadro(agora)", "async function quadro(agora)")
        .replace("function desenharQuadroDoTeste(agora)", "async function desenharQuadroDoTeste(agora)")
        .replace("conferirCanvasDoTeste(); desenharQuadroDoTeste(agora);", "conferirCanvasDoTeste(); await desenharQuadroDoTeste(agora);")
        .replace("const passos = Math.floor(teste.acumulado / PASSO);\n      if (passos) {\n        teste.acumulado -= passos * PASSO;", `let passos = 0;
      while (teste.acumulado >= PASSO) {
        teste.acumulado -= PASSO;
        passos++;
      }
      if (passos) {`);
      const avanco = "if (largouNoTeste() || !noCheckpoint()) teste.motor.avancar(passos);";
      assert(texto.includes(avanco));
      texto = texto.replace(avanco, `if (largouNoTeste() || !noCheckpoint()) {
        const alvo = sim.passos + passos;
        teste.motor.avancar(passos);
        await window.f69.esperar(() => sim.passos === alvo);
      }`).replace(/teste\.motor \? teste\.motor\.fracao\(resto(?:, teste\.lenta)?\) : resto/, "resto");
    }
    if (modo === "perfil") {
      texto = antes(texto, "const { sim, motor, modo } = teste;", 'console.timeStamp("f69-copiaCamara");');
      texto = texto.replace("const cam = { ...teste.cam }, { width, height } = tela;",
        '$&\n  console.timeStamp("f69-workerInicio");');
      texto = antes(texto, "pintarQuadroDoTeste(sim, agora, cam, modo);", 'console.timeStamp("f69-workerFim");');
      texto = antes(texto, placar, 'console.timeStamp("f69-placar");');
      texto = antes(texto, "desenharBandeirasDoTeste(sim, dpr, cam);", 'console.timeStamp("f69-bandeiras");');
      texto = texto.replace('  if (window.f69.acompanhar) cam =',
        '  console.timeStamp("f69-calcularCamera");\n  if (window.f69.acompanhar) cam =');
      texto = texto.replace(fim, '$&\n$1console.timeStamp("f69-fim");');
    }
  } else if (arquivo === "desenho.js") {
    if (modo === "malha") texto += "\nexport { atlasDasBolinhas };\n";
    if (sonda === "limpar-quadro") {
      const fundo = "ctx.fillStyle = css(d.corDoCenario || p.terreno); ctx.fillRect(0, 0, w, h);";
      const condicao = process.env.F73_LIMPAR_QUADRO ? "if (window.f69.limparQuadro) " : "";
      texto = antes(texto, fundo, condicao + "ctx.clearRect(0, 0, w, h);");
      sonda = undefined;
    }
    if (sonda) {
      const copiaDoAtlas = /ctx\.drawImage\(atlas\.canvas, [\s\S]*?atlas\.lado \* esc\);/;
      if (["uma-copia", "snapshot-atlas", "fora-da-vista", "copia-sem-filtro", "contagem"].includes(sonda)) {
        assert.match(texto, copiaDoAtlas);
        const fora = `
          const margem = 4 / z;
          const fora = x + atlas.meio * esc < vis.x1 - margem || x - atlas.meio * esc > vis.x2 + margem ||
            y + atlas.meio * esc < vis.y1 - margem || y - atlas.meio * esc > vis.y2 + margem;`;
        if (sonda === "uma-copia" || sonda === "snapshot-atlas") {
          texto = antes(texto, "const atlas = d.direto", "let primeiraCopia = true;");
          const copiar = sonda === "uma-copia" ? "$&" : `
            (d.f73Pixel ??= new OffscreenCanvas(1, 1).getContext("2d")).drawImage(atlas.canvas, 0, 0, 1, 1, 0, 0, 1, 1);
          `;
          texto = texto.replace(copiaDoAtlas, `if (primeiraCopia) { ${copiar} primeiraCopia = false; }`);
        } else if (sonda === "fora-da-vista") {
          texto = texto.replace(copiaDoAtlas, fora + "\n          if (!fora) $&");
        } else if (sonda === "copia-sem-filtro") {
          texto = texto.replace(copiaDoAtlas, "ctx.imageSmoothingEnabled = false; $& ctx.imageSmoothingEnabled = true;");
        } else {
          texto = antes(texto, "const atlas = d.direto", `const anterior = d.atlas;
            let copias = 0, invisiveis = 0, escaladas = 0;
            const celulas = new Set();`);
          texto = texto.replace(copiaDoAtlas, fora + `
            copias++; invisiveis += Number(fora);
            escaladas += Number(Math.abs(z * atlas.lado * esc - atlas.s) > 1e-6);
            if (!fora) celulas.add(skin * GIROS + f);
            $&`);
          texto = antes(texto, "// QUEM CHEGOU some", `
            (globalThis.f73Atlas ??= []).push({ novo: !!atlas && atlas !== anterior,
              s: atlas?.s, z, copias, invisiveis, escaladas, celulas: celulas.size });`);
        }
        sonda = undefined;
      }
      const atlas = [
        "g.drawImage(adesivo, -r, -r, r * 2, r * 2);",
        "g.drawImage(luzDaBolinha, -r, -r, r * 2, r * 2);",
      ];
      const sondas = {
        atlas,
        "atlas-skin": [atlas[0]],
        "atlas-luz": [atlas[1]],
        rampa: ["desenharRampa(ctx, pista, indicesDasParedes, pisos);"],
        copia: ["ctx.drawImage(t.canvas, BORDA - e,"],
        plataforma: ["desenharPlataforma(d, g, S / dpr, NADA,"],
        "sombra-piso": ["ctx.drawImage(sb.canvas, sb.x0, sb.y0, sb.w, sb.h);"],
        "sombra-plataforma": ["ctx.drawImage(sp.canvas, sp.x0, sp.y0, sp.w, sp.h);"],
        "borrado-queda": ['g.strokeStyle = "#000"; g.stroke();', 'encherPiso(g, doBloco, "#000");'],
        "bolinhas-caindo": ["desenharQuedas(d, ctx, sim, alto, false, fracao);",
          "desenharQuedas(d, ctx, sim, alto, true, fracao);"],
        "sombra-bolinhas": [
          "ctx.drawImage(sc.canvas, x + sc.x0, y + sc.y0, sc.w, sc.h);",
          "ctx.drawImage(sc.canvas, x + sc.x0 * esc, y + sc.y0 * esc, sc.w * esc, sc.h * esc);",
        ],
        "topos-postes": ["ctx.drawImage(topoDoPoste(d, r), xp, yp, lado, lado);"],
        "pintar-bolinhas": ["ctx.drawImage(atlas.canvas, (f % atlas.colunas)"],
        "cenario": ['if (v.cenario !== "nenhum" && !pula.has("cenario") && nitidez > 0)'],
        "queda": ["if (queda) desenharQuedaDosBlocos(d, ctx, z, dpr, vis, sim, alto, fracao, queda, cam.zoom);"],
      };
      assert(!sonda || sonda === "montagem-filtro-baixo" || sonda in sondas, `Sonda desconhecida: ${sonda}`);
      for (const alvo of sondas[sonda] ?? []) {
        assert(texto.includes(alvo), alvo);
        if (sonda === "borrado-queda") {
          const i = texto.indexOf('encherPiso(g, doBloco, "#000");');
          texto = texto.slice(0, i) + texto.slice(i).replace(alvo, "void 0;");
        } else if (sonda === "bolinhas-caindo") {
          texto = texto.replaceAll(alvo, "void 0;");
        } else if (alvo.endsWith(";")) texto = texto.replace(alvo, "void 0;");
        else if (sonda === "cenario") texto = texto.replace(alvo, "if (false)");
        else if (sonda === "pintar-bolinhas") {
          texto = texto.replace(/ctx\.drawImage\(atlas\.canvas, [\s\S]*?atlas\.lado \* esc\);/, "void 0;");
        } else {
          texto = texto.split("\n").map(linha => linha.includes(alvo) ? linha.replace(linha.trim(), "void 0;") : linha).join("\n");
        }
      }
      if (sonda === "montagem-filtro-baixo") {
        const inicio = texto.indexOf("function atlasDasBolinhas");
        assert(inicio >= 0);
        texto = texto.slice(0, inicio) + texto.slice(inicio).replace('g.imageSmoothingQuality = "high";', 'g.imageSmoothingQuality = "low";');
      }
    }
    if (modo === "perfil") {
      for (const [ponto, nome] of [
        ["const { pista, visual: v, paleta: p, L } = d;", "cenario"],
        ["const queda = d.queda &&", "preparoQueda"],
        ["const sp = d.sombraDaPlataforma;", "sombraPlataforma"],
        ["desenharQuedas(d, ctx, sim, alto, false, fracao);", "bolinhasCaindoAtras"],
        ['if (d.direto || pula.size) desenharPlataforma', "ladrilhos"],
        ["if (queda) desenharQuedaDosBlocos", "queda"],
        ["const caidos = queda && queda.caidos", "turbos"],
        ["const passo = Math.max(1, 1.2 / Math.max(0.2, cam.zoom)", "bolinhasCaminho"],
        ["for (const [bs, x, y, esc] of vivas)", "sombrasBolinhas"],
        ["const pulso = 0.6", "bolinhasPreencher"],
        ["for (const b of caindoNoBuraco)", "atlasFim"],
        ["const [qx, qy] = alto(v.poste)", "postes"],
        ['rotores.forEach((r, i) => { if (!r.caiu) comTremor(ctx, r.bloco, () => desenharRotor(ctx, r, d, fracao, alto, "topo"', "resto"],
      ]) texto = antes(texto, ponto, `console.timeStamp("f69-${nome}");`);
    }
    if (modo === "prova") {
      texto = texto
        .replace("agora - d.inicioDoQuadro > TEMPO_DOS_LADRILHOS", "window.f69.gastoDosLadrilhos > TEMPO_DOS_LADRILHOS")
        .replace("performance.now() - (d.inicioDoQuadro ?? agora) < TEMPO_DOS_LADRILHOS / 2",
          "window.f69.gastoDosLadrilhos < TEMPO_DOS_LADRILHOS / 2");
      if (process.env.F73_DIAGNOSTICO_QUADRO) {
        const entrada = "export function desenharQuadro(d, ctx, cam, w, h, dpr, sim, fracao, agora, antesDasBolinhas = null) {";
        assert(texto.includes(entrada));
        texto = texto.replace(entrada, "$&\n  ctx = window.f69.instrumentarQuadro?.(d, ctx, sim) ?? ctx;");
      }
    }
  } else if (modo === "perfil" && arquivo === "teste-no-worker.js") {
    texto = texto.replace("function aplicarRetrato(sim, m) {", '$&\n  console.timeStamp("f69-retratoInicio");');
    texto = texto.replace('\n}\n\nlet sessao;', '\n  console.timeStamp("f69-retratoFim");\n}\n\nlet sessao;');
  } else if ((modo === "prova" || modo === "fita") && arquivo === "teste-worker.js") {
    texto = antes(texto, "numeros, extras, eventos, pedacos,", "provaF69: assinatura(sim),");
  } else if ((modo === "prova" || modo === "fita") && arquivo === "teste-no-worker.js") {
    texto = texto.replace("function aplicarRetrato(sim, m) {", "$&\n  sim.provaF69 = m.provaF69;");
  }
  return texto;
}

export function usarWorkerNaFita(texto) {
  const cadencia = Number(process.env.F73_FITA_DT ?? 100);
  assert(Number.isFinite(cadencia) && cadencia > 0);
  texto = 'import { prepararCamera } from "/apoio/camera.mjs";\n' + texto;
  texto = antes(texto, "const { pista: p, sim, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro);",
    "const preparo = {};");
  texto = texto.replace("const { pista: p, sim, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro);", `
  const { pista: p, sim: temporaria, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro, preparo);
  F.liberar(temporaria);
  const { abrirMotorDoTeste } = await importar("teste-no-worker.js");
  let falha;
  const motor = abrirMotorDoTeste(p, { quantas: n, lugares: preparo.lugares, semente: 123456789 },
    mensagem => { falha = mensagem; });
  await motor.pronto;
  const sim = motor.sim;
  const avancar = async () => {
    const espera = motor.avancar();
    if ((espera && !await espera) || falha) throw Error(falha || "Worker interrompido");
    motor.adiantar();
  };
  let cortePendente;
  const encenarQueda = { derrubarBlocos: (_, ids) => { cortePendente = motor.derrubarBlocos(ids); } };
`);
  return texto.replace("F.largar(sim);", 'if (!await motor.largar()) throw Error("O Worker não largou");\n  const seguir = prepararCamera(p);')
    .replace("function reproduzirQuadros(tomadas, rodada) {", "function reproduzirQuadros(tomadas, rodada, limite = fita.length) {")
    .replace("for (const [i, quadro] of fita.entries())", "for (const [i, quadro] of fita.slice(0, limite).entries())")
    .replace(/  window\.f40Entrelaçar = [\s\S]*?(?=  window\.f40Prova)/, `
  let grupoDaFita;
  window.f40MontarGrupo = ids => {
    const telas = ids.map(() => criarTela(true));
    const tomadas = ids.map((id, i) => criarTomada(id, telas[i], true));
    grupoDaFita = { telas, tomadas };
  };
  window.f40RodarGrupo = (rodada, aquecerCurto) =>
    reproduzirQuadros(grupoDaFita.tomadas, rodada, aquecerCurto ? cobertura.aquecimento + 3 : undefined);
  window.f40LimparGrupo = () => {
    for (const tomada of grupoDaFita.tomadas) tomada.liberar();
    for (const tela of grupoDaFita.telas) { tela.canvas.width = 0; tela.canvas.remove(); }
    grupoDaFita = undefined;
  };
  window.f40Entrelaçar = (ids, rodada) => {
    f40MontarGrupo(ids);
    try { return f40RodarGrupo(rodada, false); } finally { f40LimparGrupo(); }
  };

`)
    .replace("fita.push({ cam, queda, estado, grade, aquecendo: i < 0, agora: 1800 + passoRelogio * (1000 / 60) });", `
      const agora = 1800 + passoRelogio * ${cadencia};
      fita.push({ cam: seguir(sim, cam, agora), queda, estado, grade, aquecendo: i < 0, agora });
    `)
    .replaceAll("F.passo(sim);", "await avancar();")
    .replace("if (ativa && agenda.avancar(sim, F, i * passosPorQuadro + j + 1, true)) corte = true;", `
        if (ativa && agenda.avancar(sim, encenarQueda, i * passosPorQuadro + j + 1, true)) {
          if (!await cortePendente) throw Error("O Worker perdeu o corte");
          corte = true;
        }`)
    .replace("pedacos: pedacos.map(({ corpo, colisor, ...b }) => b),", "pedacos,")
    .replace("assinatura: F.assinatura(sim)", "assinatura: sim.provaF69")
    .replace("F.liberar(sim);", "motor.fechar();")
    .replace("iframe.src = '/' + id + '/index.html';", "iframe.src = '/' + id + '/index.html?worker=1';")
    .replace("  return { cobertura, assinatura };", `
  window.f71PrimeiroDiff = (id, indice) => {
    const contextos = [criarTela(true), criarTela(true)];
    const tomadas = [base, id].map((lado, i) => criarTomada(lado, contextos[i]));
    const leitura = new OffscreenCanvas(largura, altura).getContext("2d", { willReadFrequently: true });
    try {
      let agora = 0;
      Object.defineProperty(performance, "now", { configurable: true, value: () => agora });
      for (let i = 0; i <= indice; i++) {
        agora = fita[i].agora;
        for (const tomada of tomadas) tomada.desenhar(i, fita[i]);
      }
      const [a, b] = contextos.map(cx => {
        leitura.globalCompositeOperation = "copy";
        leitura.drawImage(cx.canvas, 0, 0);
        return leitura.getImageData(0, 0, largura, altura).data;
      });
      let quantidade = 0, maior = 0, exemplos = [];
      for (let i = 0; i < a.length; i += 4) {
        let dif = 0;
        for (let k = 0; k < 4; k++) dif = Math.max(dif, Math.abs(a[i + k] - b[i + k]));
        if (!dif) continue;
        quantidade++;
        maior = Math.max(maior, dif);
        if (exemplos.length < 8) exemplos.push([i / 4 % largura, Math.floor(i / 4 / largura),
          [...a.subarray(i, i + 4)], [...b.subarray(i, i + 4)]]);
      }
      return { quantidade, maior, exemplos, cam: fita[indice].cam };
    } finally {
      delete performance.now;
      for (const tomada of tomadas) tomada.liberar();
      for (const cx of contextos) { cx.canvas.width = 0; cx.canvas.remove(); }
    }
  };
  return { cobertura, assinatura,
    camera: { posicoes: new Set(fita.map(q => q.cam.x + ":" + q.cam.y)).size,
      zooms: new Set(fita.map(q => q.cam.zoom)).size } };
`);
}
