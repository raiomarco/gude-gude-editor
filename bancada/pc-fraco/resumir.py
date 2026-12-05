import argparse
import collections
import gzip
import json
import statistics

PERFIS = 'abcd'
LADOS = ('original', 'candidata')


def numero(valor, casas=1):
    return f'{valor:.{casas}f}'.replace('.', ',')


def campo(amostra, chave):
    for item in chave.split('.'):
        if not isinstance(amostra, dict):
            return None
        amostra = amostra.get(item)
    if isinstance(amostra, list):
        return statistics.median(amostra)
    return amostra


def medida(amostra, chave):
    if chave == 'ciclos.retidos':
        return statistics.median(c['depois'] for c in amostra['ciclos']) if amostra.get('ciclos') else None
    return campo(amostra, chave)


def ler(caminho):
    abrir = gzip.open if caminho.endswith('.gz') else open
    grupos = collections.defaultdict(dict)
    with abrir(caminho, 'rt', encoding='utf-8') as fonte:
        for linha in fonte:
            r = json.loads(linha)
            if 'caso' not in r or r.get('sessao') in ('etapas', 'etapas-detalhe', 'fumaca'):
                continue
            chave = (r['par'], r['caso'], r['perfil'])
            tomada = (r['rodada'], r['lado'])
            if tomada in grupos[chave]:
                raise ValueError(f'Tomada duplicada: {chave}, {tomada}')
            grupos[chave][tomada] = r
    return grupos


def par(grupo, chave, *, maior=False, casas=1, vitorias=False, escala=1):
    pares = []
    for rodada in range(1, 4):
        valores = []
        for lado in LADOS:
            amostra = grupo.get((rodada, lado), {})
            if amostra.get('falha') or amostra.get('erro') or amostra.get('erros'):
                break
            valor = medida(amostra, chave)
            if valor is None:
                break
            valores.append(valor * escala)
        if len(valores) == 2:
            pares.append(valores)
    if not pares:
        return '—'
    esquerda, direita = zip(*pares)
    mediana = lambda dados: numero(statistics.median(dados), casas)
    texto = f'{mediana(esquerda)} → {mediana(direita)}'
    if vitorias:
        ganhos = sum(b > a if maior else b < a for a, b in pares)
        texto += f' ({ganhos}/{len(pares)})'
    elif len(pares) != 3:
        texto += f' ({len(pares)} par(es))'
    return texto


def tabela(cabecalho, linhas):
    print('| ' + ' | '.join(cabecalho) + ' |')
    print('| ' + ' | '.join(['---'] + ['---:'] * (len(cabecalho) - 1)) + ' |')
    for linha in linhas:
        print('| ' + ' | '.join(linha) + ' |')


def principais(grupos):
    comuns = ['Pista', 'Bolinhas', 'Modo'] + list(PERFIS.upper())
    pistas = [('cima1', 'Cima1'), ('cima4', 'Maratona')]
    for familia in ('nativo', 'queda', 'controle'):
        titulos = {'nativo': 'Testar sem queda', 'queda': 'Testar com queda simulada',
                   'controle': 'Controle da queda, com a mesma distribuição inicial'}
        print(f'\n### {titulos[familia]}\n')
        for metricas in [('fps', 'FPS', 1), ('ritmo', 'Velocidade da simulação (%)', 100)]:
            campo, titulo, escala = metricas
            print(f'**{titulo}**\n')
            linhas = []
            for id, nome in pistas:
                for n in (200, 1000):
                    for modo in ('simples', '3d'):
                        caso = f'{familia}/{id}/{n}/{modo}'
                        if not any(('otimizado', caso, perfil) in grupos for perfil in PERFIS):
                            continue
                        linha = [nome, str(n), '3D' if modo == '3d' else 'Simples']
                        linha.extend(par(grupos.get(('otimizado', caso, perfil), {}), campo, escala=escala) for perfil in PERFIS)
                        linhas.append(linha)
            tabela(comuns, linhas)
            print()
    print('### Editor e abertura do Testar\n')
    itens = [
        ('Arrastar uma peça no editor (FPS)', 'editor', 'arrasto.fps', 1),
        ('Zoom no editor (FPS)', 'editor', 'zoom.fps', 1),
        ('Confirmar geração de código (ms)', 'editor', 'codigo.ms', 1),
    ]
    for pista, nome in pistas:
        for n in (200, 1000):
            bolinhas = f'{n:,}'.replace(',', '.')
            itens.append((f'Largar na {nome} com {bolinhas} bolinhas (s)', f'abrir/{pista}/{n}/simples', 'largarMs', 0.001))
    itens.append(('Largar na pista do editor com 200 peças (s)', 'abrir/editor200/200/simples', 'largarMs', 0.001))
    tabela(['Métrica'] + list(PERFIS.upper()), (
        [titulo] + [par(grupos.get(('otimizado', caso, perfil), {}), metrica, escala=escala, casas=2 if escala < 1 else 1) for perfil in PERFIS]
        for titulo, caso, metrica, escala in itens
    ))


ISOLADOS = {
    'editor-setas': ('arrasto.fps', 'arrasto com Setas (FPS)', True, 1, 1),
    'testar-ciclo': ('ciclos.retidos', 'canvas e sombras retidos ao voltar (MP)', False, 3, 0.000001),
    'funis-js': ('fisicaP95', 'p95 da física no funil (ms/quadro)', False, 1, 1),
    'canhoes-fora': ('desenhoP95', 'p95 do desenho 3D perto de um canhão (ms)', False, 1, 1),
    'caminhos-simples-queda': ('desenhoP95', 'p95 do desenho simples com queda (ms)', False, 1, 1),
    'fases-dos-turbos': ('desenhoP95', 'p95 do desenho 3D com queda (ms)', False, 1, 1),
    'queda-sombra': ('desenhoP95', 'p95 do desenho 3D com queda (ms)', False, 1, 1),
    'codificar': ('codigo.ms', 'gerar código (ms)', False, 1, 1),
    'pas-rapidas': ('ritmo', 'ritmo no Testar simples (%)', True, 1, 100),
    'leituras-rapier': ('ritmo', 'ritmo no Testar simples (%)', True, 1, 100),
    'grade-fina': ('largarMs', 'largada a frio (s)', False, 2, 0.001),
    'preparar-pista': ('abrir.pronto', 'Recomeçar na mesma pista (s)', False, 2, 0.001),
    'ima-editor': ('arrasto.fps', 'arrastar (FPS)', True, 1, 1),
    'montagem-editor': ('arrasto.fps', 'arrastar (FPS)', True, 1, 1),
    'queda-rampa': ('desenhoP95', 'p95 do desenho 3D com queda (ms)', False, 1, 1),
    'desenho-cache': ('desenhoP95', 'p95 do desenho 3D (ms)', False, 1, 1),
    'reuso-editor': ('arrasto.fps', 'arrastar (FPS)', True, 1, 1),
    'queda-ladrilhos': ('desenhoP95', 'p95 do desenho 3D com queda (ms)', False, 1, 1),
    'diagnostico-testar': ('largarMs', 'largada a frio na Cima1 (ms)', False, 1, 1),
    'worker-testar': ('fps', 'cadência da Maratona (FPS)', True, 1, 1),
    'queda-piso': ('desenhoP95', 'p95 do desenho 3D com queda (ms)', False, 1, 1),
}


def isolados(grupos):
    linhas = []
    for id, padrao in ISOLADOS.items():
        casos = sorted({caso for variante, caso, _ in grupos if variante == id})
        for caso in casos:
            metrica, rotulo, maior, casas, escala = padrao
            if id == 'reuso-editor' and caso.startswith('abrir/'):
                metrica, rotulo, maior, casas, escala = ISOLADOS['diagnostico-testar']
            linha = [f'`{id}`', rotulo + (f' · {caso.rsplit("/", 1)[-1]}' if id == 'worker-testar' else '')]
            linha.extend(par(grupos.get((id, caso, perfil), {}), metrica, maior=maior, casas=casas, escala=escala, vitorias=True) for perfil in PERFIS)
            linhas.append(linha)
    tabela(['Variante', 'Métrica'] + list(PERFIS.upper()), linhas)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description='Resume as três tomadas pareadas da F34')
    cli.add_argument('amostras')
    cli.add_argument('secao', choices=['principal', 'isolados'])
    opcoes = cli.parse_args()
    grupos = ler(opcoes.amostras)
    (principais if opcoes.secao == 'principal' else isolados)(grupos)
