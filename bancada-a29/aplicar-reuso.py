import sys
caminho = sys.argv[1]
s = open(caminho, encoding='utf-8').read()
def troca(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:60])
    s = s.replace(a, b)
troca('export function montarPista(definicao, { quantas = 1000, lados = true, campo = 0, encontros = true, ate = null } = {}) {\n',
'''// (arrasto no editor) As peças de um bloco que não mudou de lugar, de giro nem de
// geometria são as mesmas do quadro anterior. Só na montagem rápida (lados: false).
const pecasGuardadas = new WeakMap();
const LISTAS_DA_PECA = ["zonas", "pisos", "paredes", "postes", "obstaculos", "turbos", "bumpers", "caixas", "rotores", "canhoes", "funis"];
const DONOS_DA_PECA = [["pisos", "blocoDoPiso"], ["paredes", "blocoDaParede"], ["postes", "blocoDoPoste"], ["obstaculos", "blocoDoObstaculo"]];
const pecaSemEstado = (b, g) => !ehComeco(b.tipo) && !BLOCOS[b.tipo].final && !g.arco && !g.portal && !(g.saidasDePortal || []).length && !(g.botoes || []).length && !(g.portas || []).length;
export function montarPista(definicao, { quantas = 1000, lados = true, campo = 0, encontros = true, ate = null, reuso = false } = {}) {
  reuso = reuso && !lados && ate === null;
''')
troca('''    const T = transformacao(b), P = T.ponto, D = T.dir;
    const z0 = pista.zonas.length, formas = [];
''','''    const T = transformacao(b), P = T.ponto, D = T.dir;
    const guardada = reuso ? pecasGuardadas.get(b) : undefined;
    if (guardada && guardada.g === g && guardada.id === b.id && guardada.tipo === b.tipo && Object.is(guardada.x, T.x) && Object.is(guardada.y, T.y) && Object.is(guardada.angulo, T.angulo)) {
      const z0 = pista.zonas.length;
      for (const k of LISTAS_DA_PECA) { const de = guardada.listas[k], para = pista[k]; for (let i = 0; i < de.length; i++) para.push(de[i]); }
      for (const [k, dono] of DONOS_DA_PECA) { const n = guardada.listas[k].length, para = pista[dono]; for (let i = 0; i < n; i++) para.push(b.id); }
      const c = conexoes.get(b.id) || conexoesDoBloco(b, quantas);
      const registro = { id: b.id, tipo: b.tipo, zonas: [z0, pista.zonas.length], formas: guardada.formas, caixa: guardada.caixa,
                         entradas: c.entradas, saidas: c.saidas, entrada: c.entrada, saida: c.saida, caminho: guardada.caminho,
                         inicio: c.entrada || { p: [T.x, T.y], t: T.angulo, W: 0 }, fim: c.saida || c.entrada || { p: [T.x, T.y], t: T.angulo, W: 0 } };
      pista.blocos.push(registro);
      info.set(b.id, registro);
      continue;
    }
    const marcas = reuso && pecaSemEstado(b, g) ? LISTAS_DA_PECA.map((k) => pista[k].length) : null;
    const z0 = pista.zonas.length, formas = [];
''')
troca('''    pista.blocos.push(registro);
    info.set(b.id, registro);
  }
  // PORTAL: cada Azul''','''    pista.blocos.push(registro);
    info.set(b.id, registro);
    if (marcas) pecasGuardadas.set(b, { g, id: b.id, tipo: b.tipo, x: T.x, y: T.y, angulo: T.angulo, formas, caixa: registro.caixa, caminho: registro.caminho,
                                        listas: Object.fromEntries(LISTAS_DA_PECA.map((k, i) => [k, pista[k].slice(marcas[i])])) });
  }
  // PORTAL: cada Azul''')
open(caminho, 'w', encoding='utf-8').write(s)
