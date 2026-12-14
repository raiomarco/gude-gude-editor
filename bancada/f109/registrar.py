"""Guarda estado da R5 e câmera efetiva na abertura da prova de cortes."""
from pathlib import Path
import sys
p=Path(sys.argv[1])
def adaptar(q,pares):
    s=q.read_text()
    for a,b in pares:
        assert s.count(a)==1,a
        s=s.replace(a,b)
    q.write_text(s)
d=p/'cortes/f85-exec/prova/f81/3d'
adaptar(d/'pagina-f85.mjs',[
    ('    f69.rgbaAbertura =','    const cam={...teste.cam};\n    f69.abertura={cam,efetiva:window.camInicial};\n    f69.rgbaAbertura ='),
    ('return { rgba: f69.rgbaAbertura, cam: { ...teste.cam },','return { abertura:f69.abertura, rgba: f69.rgbaAbertura, cam,'),
    ('return { cam: { ...teste.cam }, pistas:', 'return { abertura:f69.abertura, cam: { ...teste.cam }, pistas:')])
a='corpo = instrumentar(arquivo, corpo.toString(), modo === "pixel" ? "fita" : modo, sonda);'
adaptar(d/'medir-f85.mjs',[
    (a,a+'''
          if(arquivo==="externo.js") corpo=corpo
            .replace("function desenharSimples(sim, fracao, dpr, agora) {", "$& if (sim===SIM_VAZIO) window.camInicial={...teste.cam};")
            .replace("function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {", "$& if (sim===SIM_VAZIO) window.camInicial={...cam};");'''),
    ('    if (somenteAbertura) {','    assert(config.abertura.efetiva); assert.deepEqual(config.abertura.efetiva,config.abertura.cam);\n    if (somenteAbertura) {'),
    ('    aberturas.push((await emPagina(browser, "v27", caso, null, true)).rgba);','    const amostra=await emPagina(browser, "v27", caso, null, true);\n    assert.deepEqual(amostra.abertura,originais[0].config.abertura);\n    aberturas.push(amostra.rgba);'),
    ('    assert.equal(amostra.quadros.length, esperado.quadros.length);','    assert.deepEqual(amostra.config.abertura,esperado.config.abertura);\n    assert.equal(amostra.quadros.length, esperado.quadros.length);'),
    ('nome, caso, reproducoes: originais.length','nome, caso, abertura:esperado.config.abertura, aberturas, reproducoes: originais.length')])
adaptar(p/'oficial/bancada/rodada-v2.9/pixels.mjs',[
    ('cameras:b.map(q=>q.camera)','estados:a.map(estado),cameras:b.map(q=>q.camera)')])
