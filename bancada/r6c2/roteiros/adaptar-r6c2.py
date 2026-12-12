from pathlib import Path
import sys

root = Path(sys.argv[1])
medir = root / 'oficial/3d/medir.mjs'
pagina = medir.with_name('pagina.mjs')

def trocar(texto, velho, novo):
    assert texto.count(velho) == 1, velho
    return texto.replace(velho, novo)

s = medir.read_text()
s = trocar(s, 'const servidor = createServer((req, res) => {', '''const tratamentos = ["controle", "rede40", "rede80", "carga", "preload"];
const tratamento = process.env.R6C2_TRATAMENTO ?? "controle";
assert(tratamentos.includes(tratamento));
const atraso = { rede40: 40, rede80: 80 }[tratamento] ?? 0;
const rede = [];
const servidor = createServer(async (req, res) => {''')
s = trocar(s, '        if (["externo.js", "desenho.js"', '''        if (tratamento === "preload" && arquivo === "index.html" && id === "v27") {
          const modulos = ler("3096e50", "index.html").toString().match(/^<link rel="modulepreload" href="[^"]+">$/gm);
          assert.equal(modulos.length, 13);
          corpo = corpo.toString().replace("</head>", modulos.join("\\n") + "\\n</head>");
        }
        if (["externo.js", "desenho.js"''')
s = trocar(s, '    res.setHeader("Content-Type", tipos[arquivo.split', '''    if (atraso && arquivo !== "index.html") {
      const inicio = performance.now();
      await new Promise(ok => setTimeout(ok, atraso));
      rede.push(performance.now() - inicio);
    }
    res.setHeader("Content-Type", tipos[arquivo.split''')
s = trocar(s, '      capturar: process.env.F73_CAPTURAR', '''      limitePrefixo: process.env.R6C2_PREFIXO === "1" ? 1 : undefined,
      hashAlvo: "6d60dedfd18bf813bf07f3e52b3128b1698569ec0e718caa89acdceb88cbfd28",
      capturar: process.env.F73_CAPTURAR''')
s = trocar(s, 'async function revalidar(browser, caso) {', '''async function isolar(browser, caso) {
  const hist = JSON.parse(readFileSync(process.env.R6C2_HISTORICO, "utf8"));
  assert.deepEqual(caso, hist.caso);
  const total = Number(process.env.R6C2_TOMADAS ?? 30);
  const lote = Number(process.env.R6C2_LOTE ?? 1);
  assert(Number.isInteger(total) && total > 0 && total <= 300);
  assert(Number.isInteger(lote) && lote >= 1 && lote <= 2);
  const ids = (process.env.R6C2_LADOS ?? "v27,candidata").split(",");
  assert(ids.every(id => copias[id]));
  for (let i = 1; i <= total; i += lote) {
    const agenda = Array.from({length: Math.min(lote, total - i + 1)}, (_, k) => i + k);
    const ordens = agenda.map(n => n % 2 ? ids : [...ids].reverse());
    for (let lado = 0; lado < ids.length; lado++) {
      const resultados = await Promise.allSettled(ordens.map(ordem => emPagina(browser, ordem[lado], caso, provar)));
      for (const [k, resultado] of resultados.entries()) {
        if (resultado.status === "rejected") throw resultado.reason;
        const t = resultado.value;
        assert(t.quadros.length === hist.estados.length ||
          (process.env.R6C2_PREFIXO === "1" && t.quadros.length === 1));
        assert.deepEqual(t.cortes, hist.cortes, "Agenda de cortes");
        assert.deepEqual(t.quadros.map(({rgba, ...estado}) => estado), hist.estados.slice(0, t.quadros.length),
          "Estado, pose ou câmera efetiva divergiu da R6c");
        const hashes = [t.abertura, ...t.quadros.map(q => q.rgba)];
        const fora = hashes.flatMap((h, j) => j === 0 ? [] : h === hist.ref[j] || h === hist.controle[j] ? [] : [j]);
        emitir({tipo:"isolada", caso, id:ordens[k][lado], ordem:agenda[k], tratamento, hashes, fora,
          estadoConferido:true, cortes:t.cortes, camera:t.quadros[0].cam, carga:t.carga});
        if (process.env.R6C2_ATE_ALVO === "1" && hashes[1] === "6d60dedfd18bf813bf07f3e52b3128b1698569ec0e718caa89acdceb88cbfd28") return;
      }
    }
  }
}

async function revalidar(browser, caso) {''')
s = trocar(s, '    const inicio = Number(process.env.F73_INICIO_CASO', '''    if (process.env.R6C2_ISOLAR === "1") {
      assert.equal(casos.length, 1);
      assert.match(renderer, /^ANGLE \\(NVIDIA, Vulkan /);
      await isolar(browser, casos[0]);
      const tempos = rede.sort((a,b) => a-b);
      emitir({tipo:"rede", tratamento, pedidos:tempos.length, minimo:tempos[0],
        mediana:tempos[tempos.length >> 1], maximo:tempos.at(-1)});
    } else {
    const inicio = Number(process.env.F73_INICIO_CASO''')
pos=s.index('\n  } else throw Error', s.index('if (process.env.R6C2_ISOLAR'))
s=s[:pos]+'\n    }'+s[pos:]
medir.write_text(s)
s=pagina.read_text()
s=trocar(s, 'corteOcupado, dt, capturar })', 'corteOcupado, dt, capturar, limitePrefixo, hashAlvo })')
s=trocar(s, '  for (let i = 0; i < 3; i++) await quadro("porteira", 70);', '''  for (let i = 0; i < 3; i++) {
    await quadro("porteira", 70);
    if (quadros.length === limitePrefixo && quadros[0].rgba !== hashAlvo) {
      return { quadros, cortes, abertura: f69.rgbaAbertura, captura, canhao };
    }
  }''')
pagina.write_text(s)
