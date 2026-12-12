"""Acrescenta à F73 uma busca por dois hashes, mais reversões e uma sonda de chamadas."""
import gzip
import json
from pathlib import Path
import subprocess
import sys

t = Path(sys.argv[1])
assert t.name.startswith('gude-r6c2-') and t.parent == Path('/tmp')
saida = t / 'dados'
fontes = Path('bancada/r6c2/evidencias/matriz/f73')
for nome, perfil, inicio in [('abertura', 'a-w0-2', '1709cc59'), ('porteira', 'a-w1-9', '807b5f50')]:
    with gzip.open(fontes / f'f73-{perfil}.jsonl.gz', 'rt') as arq:
        dados = [json.loads(l) for l in arq if l.startswith('{')]
    erro, = (r for r in dados if r['tipo'] == 'tomada' and r['falta'])
    ref, = (r for r in dados if r['tipo'] == 'referencia' and r['caso'] == erro['caso'])
    j, = erro['falta']
    assert erro['candidata'][j].startswith(inicio)
    ref.update(indice=j, alvo=erro['candidata'][j], perfilF73=perfil, candidata=erro['candidata'])
    (saida / f'{nome}.json').write_text(json.dumps(ref) + '\n')

def trocar(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)

variantes = (t / 'variantes.py').read_text()
variantes = trocar(variantes, 'for grupo, arquivos in grupos.items():', '''
# Desativa o snapshot no ponto comum aos dois motores.
sem_foto = trocar(f, "const MINIMO_DE_PECAS_PARA_SNAPSHOT = 4096;", "const MINIMO_DE_PECAS_PARA_SNAPSHOT = Infinity;")
caminhos = reverter(e, e0, "export function caminhosDaPista(", "export function desenharChaoDaPista(")
sem_limpeza = trocar(x, "teste.desenho.limparSuperficie = !!teste.motor && (sim.passos === 0 || teste.motor.esperouEmCorrida);",
                   "teste.desenho.limparSuperficie = !!teste.motor && sim.passos !== 0 && teste.motor.esperouEmCorrida;")
grupos.update({"snapshot": {nome_f: sem_foto}, "caminhos": {nome_e: caminhos}, "sem-limpeza": {nome_x: sem_limpeza}})
for grupo, arquivos in grupos.items():''')
with (saida / 'grupos.tsv').open('w') as dest:
    subprocess.run(['python3', '-', 'b340a53', '5299be8', str(t / 'variantes.index')],
                   input=variantes, text=True, stdout=dest, check=True)

medir = t / 'oficial/3d/medir.mjs'
pagina = medir.with_name('pagina.mjs')
s = medir.read_text()
# Executar a reversão no lugar da candidata preserva a query do Worker.
s = trocar(s, '  let workers = 0;', '''  let workers = 0;
  if (process.env.DIAG_CHAMADAS) pagina.on("console", msg => {
    if (msg.text().startsWith("r6c2 ")) emitir({tipo:"chamada", id, evento:msg.text().slice("r6c2 ".length)});
  });''')
s = trocar(s, '      cache.set(url, corpo);', r'''      if (process.env.DIAG_CHAMADAS && id === "candidata" && arquivo.endsWith(".js")) {
        const funcoes = ["agendarPreparoDoTeste","aoPrepararTeste","desenharPistaPequena","prepararTexturas",
          "prepararBaseFixa","usaRasterDeCobertura","criarSimulacaoDoTeste","prepararPista","criarDesenho",
          "atlasDasBolinhas","desenharSimples","caminhosDaPista","desenharQuadro","chaveDaMontagem"];
        for (const nome of funcoes) {
          const rx = new RegExp("function " + nome + "[(][^)]*[)] [{]");
          corpo = corpo.toString().replace(rx, '$&\n console.debug("r6c2 ' + nome + '", typeof window === "object" ? "janela" : "worker");');
        }
        corpo = corpo.toString().replace("mundoVazioDoTeste = {",
          'console.debug("r6c2 snapshot", typeof window === "object" ? "janela" : "worker"); mundoVazioDoTeste = {');
      }
      cache.set(url, corpo);''')
s = trocar(s, '      alvoAbertura: extraInicial?.alvoAbertura,', '''      alvoAbertura: extraInicial?.alvoAbertura, sinalizar:!!process.env.DIAG_CHAMADAS,''')
s = trocar(s, '    if (config.fitaAteAbertura) {', '''    if (config.abertura?.png) {
      writeFileSync(join(process.env.TMPDIR, id+"-"+config.abertura.rgba+".png"), Buffer.from(config.abertura.png,"base64"));
      delete config.abertura.png;
    }
    if (config.fitaAteAbertura) {''')
s = trocar(s, '    if (r.captura && process.env.R6C2_ISOLAR === "1") {', '''    if (r.captura && process.env.DIAG_HIST) {
      writeFileSync(join(process.env.TMPDIR,id+"-"+r.quadros[0].rgba+".png"), Buffer.from(r.captura,"base64"));
      delete r.captura;
    }
    if (r.captura && process.env.R6C2_ISOLAR === "1") {''')
s = s[:s.index('async function isolar(')] + (t / 'desvios.mjs').read_text() + '\n' + s[s.index('async function revalidar('):]
medir.write_text(s)

s = pagina.read_text()
s = trocar(s, 'somenteAbertura, alvoAbertura })', 'somenteAbertura, alvoAbertura, sinalizar })')
s = trocar(s, '    if (somenteAbertura) return abertura;', '''    if (sinalizar) console.debug("r6c2 abertura lida");
    if (somenteAbertura) return abertura;
    if (alvoAbertura === abertura.rgba) {
      abertura.png = new Uint8Array(await (await cx.canvas.convertToBlob()).arrayBuffer()).toBase64();
    }''')
s = trocar(s, '    if (quadros.length === capturar) {', '''    if ((quadros.length === 0 && extraInicial?.alvos?.some(([i,h]) => i === 1 && h === rgba)) ||
        quadros.length === capturar) {''')
pagina.write_text(s)
for js in (medir, pagina):
    subprocess.run(['node', '--check', str(js)], check=True)
