"""Gera commits de teste com um grupo revertido, usando um índice descartável."""
import os
from pathlib import Path
import subprocess
import sys

base, candidata, indice = sys.argv[1:]
ambiente = dict(os.environ, GIT_INDEX_FILE=indice)

def git(*args, entrada=None):
    return subprocess.run(["git", *args], input=entrada, env=ambiente,
                          stdout=subprocess.PIPE, check=True).stdout.decode().strip()

def blob(ref, nome):
    return subprocess.check_output(["git", "show", f"{ref}:{nome}"]).decode()

def trocar(texto, de, para):
    assert texto.count(de) == 1, de
    return texto.replace(de, para)

def trecho(texto, inicio, fim):
    a = texto.index(inicio)
    return texto[a:texto.index(fim, a)]

def reverter(texto, original, inicio, fim, inicio_original=None):
    velho = trecho(texto, inicio, fim)
    novo = trecho(original, inicio_original or inicio, fim)
    return trocar(texto, velho, novo)

nome_d, nome_e, nome_f, nome_x = "desenho.js", "editor.js", "fisica.js", "externo.js"
d, e, f, x = (blob(candidata, nome) for nome in (nome_d, nome_e, nome_f, nome_x))
d0, e0, f0, x0 = (blob(base, nome) for nome in (nome_d, nome_e, nome_f, nome_x))
assert trecho(d, "  // A porteira fechada", "  // PORTAL ROSA") == trecho(d0, "  // A porteira fechada", "  // PORTAL ROSA")

atlas = reverter(d, d0, "const GIROS =", "// TURBO: o mesmo visual")
atlas = trocar(atlas, "atlasDasBolinhas(d, z, vivas, fracao, v.giro)", "atlasDasBolinhas(d, z)")
atlas = reverter(atlas, d0, "    const a = anguloDaBolinha", "      ctx.drawImage(atlas.canvas", "    let a = 0;")
miniatura = reverter(d, d0, "const MINIATURAS =", "// BUMPER e CAIXA simples", "export function desenharPistaPequena(")
texturas = trocar(d, trecho(d, "const TEXTURAS_DO_PISO", "// ---------- Caminhos"), "")
texturas = trocar(texturas, "  prepararTexturas(d, v);", trecho(d0, "  d.texturaDoChao = ", "  d.corDoCenario").rstrip())
cenario = reverter(d, d0, "    const m = d.rasterDeCobertura ? 2 : 600", "    ctx.restore();", "    ctx.fillStyle = d.arte && d.arte.chao ?")
plataforma = reverter(d, d0, "function desenharPlataforma(", "// ---------- LADRILHOS")
piso = trocar(d, "const caminho = caminhoDoPisoDoLadrilho(cacheDoPiso, pisos);", "const caminho = null;")
postos = reverter(d, d0, "  const [qx, qy]", "  rotores.forEach((r, i) => { if (!r.caiu) comTremor")
sem_preparo = trocar(e, "  agendarPreparoDoTeste(montagemCompleta);\n", "")
sem_snapshot = trocar(x, "alturaNoAr, criarSimulacaoDoTeste, largar", "alturaNoAr, criarSimulacao, largar")
sem_snapshot = trocar(sem_snapshot, "const sim = criarSimulacaoDoTeste(RAPIER, teste.pista, opcoes);",
                      "const sim = criarSimulacao(RAPIER, teste.pista, opcoes);")
sem_snapshot = trocar(sem_snapshot, "lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], quantas, prepararPista(teste.pista))",
                      "lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], quantas)")
sem_reuso = trocar(sem_snapshot, "chave !== null && montada?.chave === chave ? montada.analise : montarPista", "montarPista")
# A montagem ainda importa a grade de paredes da candidata. Mantém essa API
# e devolve à base o restante da física que a fita chama diretamente.
grade = trecho(f, "function guardarNaGrade(", "export function direcoesDaPista(")
grade += trecho(f, "export function gradeDeParedes(", "function pontasDasParedes(")
fisica_base = f0 + "\n" + grade + """
export const DURACAO_DO_CLARAO_DO_CHOQUE = 0.35;
export const criarSimulacaoDoTeste = criarSimulacao;
export function limparMundoVazioDoTeste() {}
export function prepararPista() {}
"""
rapier = "rapier2d-compat-0.14.0.es.js"
grupos = {
    "piso-path2d": {nome_d: piso},
    "plataforma": {nome_d: plataforma},
    "sonda-raster": {"raster.js": "export function usaRasterDeCobertura() { return false; }\n"},
    "cobertura-forcada": {"raster.js": "export function usaRasterDeCobertura() { return true; }\n"},
    "desenho": {nome_d: d0},
    "externo": {nome_x: x0},
    "desenho-externo": {nome_d: d0, nome_x: x0},
    "atlas": {nome_d: atlas},
    "miniaturas": {nome_d: miniatura},
    "texturas": {nome_d: texturas},
    "cenario": {nome_d: cenario},
    "postes": {nome_d: postos},
    "ocioso": {nome_e: sem_preparo},
    "snapshot-checkpoints": {nome_x: sem_snapshot},
    "montagem-snapshot-ocioso": {nome_x: sem_reuso, nome_e: sem_preparo},
    "rapier": {rapier: blob(base, rapier)},
    "fisica": {nome_f: fisica_base, nome_x: sem_snapshot, nome_e: sem_preparo, rapier: blob(base, rapier)},
}

for grupo, arquivos in grupos.items():
    git("read-tree", candidata)
    for nome, codigo in arquivos.items():
        sha = git("hash-object", "-w", "--stdin", entrada=codigo.encode())
        git("update-index", "--cacheinfo", f"100644,{sha},{nome}")
    arvore = git("write-tree")
    commit = git("commit-tree", arvore, "-p", candidata, "-m", f"R6c-2: sonda com reversão de {grupo}")
    print(grupo, commit, ",".join(arquivos), sep="\t")
