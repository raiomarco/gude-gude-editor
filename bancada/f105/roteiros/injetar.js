    if (arquivo.endsWith("/externo.js")) {
      // O controle conserva o desenho até a próxima abertura, como a v2.95.
      dados = dados.replace("teste.voltar = aoVoltar;", "$& teste.desenho = null;")
        .replace("liberarDesenho(teste.desenho);", 'if (["total","canvases","sombras","ladrilhos","rampa","outros"].includes(window.parte)) $&')
        .replace("teste.desenho = teste.def = teste.checkpoints = null;", 'if (["total","refs","desenho"].includes(window.parte)) $&')
        .replace("tela.width = tela.height = 0;", 'if (["total","tela"].includes(window.parte)) $&')
        .replace("teste.pista = null;", 'if (["total","refs","pista"].includes(window.parte)) $&')
        .replace("camadasDoTeste.liberar();", 'if (["total","camadas"].includes(window.parte)) $&')
        .replace(/const analise = montarPista\(def, .*?;/,
          'performance.mark("F105.pista"); $& performance.mark("F105.montou");')
        .replace(/const sim = criarSimulacao\(RAPIER, .*?;/,
          'performance.mark("F105.sim"); $& performance.mark("F105.fim");');
    }
    if (arquivo.endsWith("/desenho.js")) {
      const s = dados.toString(), ini=s.indexOf("export function liberarDesenho("), fim=s.indexOf("export function desenharQuadro(",ini);
      const trecho = s.slice(ini,fim).split("\n").map(l => {
        const parte = /camadaDaRampa/.test(l) ? "rampa" : /d\.ladrilhos|d\.telasLivres/.test(l) ? "ladrilhos" :
          /sombraDaPlataforma/.test(l) ? "sombras" : /d\.turbosGuardados|d\.fotos|d\.topos/.test(l) ? "outros" : "";
        return parte ? '  if (["total","canvases","'+parte+'"].includes(window.parte)) { '+l+' }' : l;
      }).join("\n");
      dados = s.slice(0,ini)+trecho+s.slice(fim);
    }
    if (arquivo.endsWith("/fisica.js")) {
      dados = dados.toString().replace("sim.celulas = montarCelulas(sim);",
        'performance.mark("F105.grade"); $& performance.mark("F105.pronta");')
        .replace("const c = { x1, y1, nx, ny, zona:",'performance.mark("F105.aloca"); $&')
        .replace("for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) preencherCelula",
          'performance.mark("F105.preenche"); $&');
    }
