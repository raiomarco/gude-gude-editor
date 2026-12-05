import argparse
import gzip
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median


LIMITE = 16.7


def ler(arquivo):
    abrir = gzip.open if str(arquivo).endswith('.gz') else open
    with abrir(arquivo, 'rt', encoding='utf-8') as dados:
        return [json.loads(linha) for linha in dados]


def p95(valores):
    return sorted(valores)[math.ceil(.95 * len(valores)) - 1]


def numero(valor):
    return f'{valor:.1f}'.replace('.', ',')


def metrica(tomada, chave):
    quadros = tomada['quadros']
    if chave == 'vsync':
        return 100 * sum(q['raf'] > 20 for q in quadros) / len(quadros)
    return p95([q[chave] for q in quadros])


def parear(arquivo):
    cabecalho, *tomadas = ler(arquivo)
    grupos = defaultdict(lambda: defaultdict(dict))
    for tomada in tomadas:
        lados = grupos[tomada['id']][tomada['r']]
        assert tomada['lado'] not in lados, tomada['id']
        lados[tomada['lado']] = tomada
    assert len(grupos) == cabecalho['casos']
    for cena, repeticoes in grupos.items():
        assert len(repeticoes) == int(cabecalho['op']['repeticoes']), cena
        for lados in repeticoes.values():
            assert lados.keys() == set(cabecalho['lados']), cena
            referencias = {
                json.dumps([t[k] for k in ('estado', 'assinatura', 'cortes', 'vivas')], sort_keys=True)
                for t in lados.values()
            }
            assert len(referencias) == 1, cena
            assert all(len(t['quadros']) == int(cabecalho['op']['quadros']) for t in lados.values()), cena
    return grupos


def classificar(arquivo):
    for cena, repeticoes in parear(arquivo).items():
        pares = [tuple(metrica(lados[l], 'principal') for l in ('base', 'alvo'))
                 for _, lados in sorted(repeticoes.items())]
        assert len(pares) == 6, cena
        amostras = [valor for par in pares for valor in par]
        acima = sum(round(min(par), 1) > LIMITE for par in pares)
        diferencas = [abs(a - b) for a, b in pares]
        ruido = median(diferencas)
        central = median(amostras)
        real = acima >= 5 and round(central - ruido, 1) > LIMITE
        yield cena, real, acima, ruido, max(diferencas), central, amostras


def imprimir_aa(arquivo):
    print('| Cenário | p95 dos seis pares A/A (ms) | Mediana | Δ A/A med. / máx. | Pares acima | Veredito |')
    print('| --- | --- | ---: | ---: | ---: | --- |')
    for cena, real, acima, ruido, maximo, central, amostras in sorted(classificar(arquivo), key=lambda x: -x[5]):
        pares = ' · '.join(f'{numero(a)}/{numero(b)}' for a, b in zip(amostras[::2], amostras[1::2]))
        estado = '**Real**' if real else 'Ruído / sem excesso confirmado'
        print(f'| `{cena}` | {pares} | {numero(central)} | {numero(ruido)} / {numero(maximo)} | {acima}/6 | {estado} |')


def imprimir_ab(arquivo):
    for cena, repeticoes in parear(arquivo).items():
        for chave in ('principal', 'desenho', 'raf', 'vsync'):
            tomadas = [{nome: metrica(t, chave) for nome, t in lados.items()} for lados in repeticoes.values()]
            a, controle = [[t[nome] for t in tomadas] for nome in ('base', 'antiga')]
            ruido = [abs(x - x2) for x, x2 in zip(a, controle)]
            def lista(dados):
                return ' '.join(numero(v) for v in dados)
            for lado in tomadas[0]:
                if lado in ('base', 'antiga'):
                    continue
                b = [t[lado] for t in tomadas]
                efeito = [y - (x + x2) / 2 for x, x2, y in zip(a, controle, b)]
                print(cena, lado, chave, f'A={numero(median(a + controle))} B={numero(median(b))}',
                      'B−média(A/A)', lista(efeito), f'mediana={numero(median(efeito))}', 'Δ A/A', lista(ruido),
                      f'máx.={numero(max(ruido))}')


def amostras_cpu(trace_file, indices):
    dados, = ler(trace_file)
    perfil, eventos = dados['profile'], dados['traceEvents']
    inicios = sorted(e['ts'] for e in eventos if e['name'] == 'a7-desenho')
    fins = sorted(e['ts'] for e in eventos if e['name'] == 'a7-fim')
    janelas = [(inicios[i], fins[i]) for i in sorted(indices)]
    nos = {no['id']: no['callFrame'] for no in perfil['nodes']}
    tempos = Counter()
    ts = perfil['startTime']
    for amostra, intervalo in zip(perfil['samples'], perfil['timeDeltas'], strict=True):
        ts += intervalo
        if not any(a <= ts < b for a, b in janelas):
            continue
        quadro = nos[amostra]
        nome = quadro['functionName'] or '(anônima)'
        fonte = quadro['url'].rsplit('/', 1)[-1]
        tempos[f'{nome} {fonte}'.rstrip()] += 1
    return tempos


def resumir_perfis(arquivo, pasta_cdp):
    cabecalho, *tomadas = ler(arquivo)
    assert len(tomadas) == cabecalho['casos'] * int(cabecalho['op']['repeticoes'])
    for tomada in tomadas:
        trace = tomada['trace']
        assert trace['swap'] and trace['comandosRaster'] and not trace['software']
        quadros = tomada['quadros']
        assert len(trace['quadros']) == len(quadros)
        cauda = sorted(range(len(quadros)), key=lambda i: quadros[i]['principal'])[-6:]
        res = [quadros[i] for i in cauda]
        trace_res = [trace['quadros'][i] for i in cauda]
        partes = set().union(*(q['partes']['tempos'] for q in res))
        por_parte = {p: median(q['partes']['tempos'].get(p, 0) for q in res) for p in partes}
        nome = tomada['id'].replace('/', '-') + f"-{tomada['lado']}-{tomada['r']}.cdp.json.gz"
        cpu = amostras_cpu(pasta_cdp / nome, cauda)
        assert cpu, nome
        yield {
            'id': tomada['id'], 'r': tomada['r'], 'cauda': [i + 1 for i in sorted(cauda)],
            'partes': dict(sorted(por_parte.items(), key=lambda p: (-p[1], p[0]))),
            'trace': {k: median(q[k] for q in trace_res) for k in trace_res[0]},
            'traceGlobal': {k: trace[k] for k in ('swap', 'comandosRaster', 'software', 'leitura')},
            'cpu': dict(cpu.most_common()), 'carga1min': tomada['carga1min'],
            'rafp95': metrica(tomada, 'raf'), 'principalp95': metrica(tomada, 'principal'),
        }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('modo', choices=('aa', 'ab', 'reais', 'topo', 'perfis'))
    parser.add_argument('arquivo', type=Path)
    parser.add_argument('--pasta-cdp', type=Path)
    argumentos = parser.parse_args()
    if argumentos.modo == 'aa':
        imprimir_aa(argumentos.arquivo)
    elif argumentos.modo == 'ab':
        imprimir_ab(argumentos.arquivo)
    elif argumentos.modo == 'reais':
        for cena, real, *_ in classificar(argumentos.arquivo):
            if real:
                print(cena)
    elif argumentos.modo == 'topo':
        candidatos = sorted(classificar(argumentos.arquivo), key=lambda x: -x[5])
        for cena, *_ in candidatos[:3]:
            print(cena)
    else:
        for perfil in resumir_perfis(argumentos.arquivo, argumentos.pasta_cdp):
            print(json.dumps(perfil, ensure_ascii=False))


if __name__ == '__main__':
    main()
