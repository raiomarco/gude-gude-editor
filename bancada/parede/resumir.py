"""Resume os JSON por processo e desenha a curva da Maratona em SVG."""

import argparse
import json
import math
from collections import defaultdict
from pathlib import Path
from statistics import mean, median


PISTAS = ("cima1", "cima2", "cima3", "cima4")
IMPLEMENTACOES = ("a", "b", "c", "d")
CORES = {"a": "#813e0a", "b": "#ae204d", "c": "#0b7161", "d": "#3657a2"}


def numero(valor):
    return f"{valor:.2f}".replace(".", ",")


def carregar(pasta):
    arquivos = sorted(pasta.glob("t0-*.json")) or sorted(pasta.glob("curvas-*-*-*-r*.json"))
    curvas, metadados = [], []
    for arquivo in arquivos:
        dados = json.loads(arquivo.read_text())
        por_vista = defaultdict(set)
        for r in dados["rows"]:
            por_vista[r["modo"], r["camera"], r["dpr"]].add(r["segundo"])
            if 1 <= r["segundo"] <= 5 and r["eliminadas_no_segundo"]:
                raise ValueError(f"A parede pegou uma bolinha no T0 em {arquivo.name}")
        if any(s != (set(range(-5, 0)) | set(range(1, 61))) for s in por_vista.values()):
            raise ValueError(f"Faltam segundos em {arquivo.name}")
        curvas.extend(dados["rows"])
        metadados.append({chave: valor for chave, valor in dados.items() if chave != "rows"} | {
            chave: dados["rows"][0][chave] for chave in ("pista", "bolinhas", "impl", "repeticao")
        })
    for pista in PISTAS:
        for n in (0, 200, 1000):
            assinaturas = {r["assinatura"] for r in metadados if r["pista"] == pista and r["bolinhas"] == n}
            if len(assinaturas) > 1:
                raise ValueError(f"Assinatura divergente para {pista} com {n} bolinhas: {assinaturas}")
    return curvas, metadados


def cobertura(curvas):
    grupos = defaultdict(set)
    for r in curvas:
        chave = tuple(r[k] for k in ("pista", "bolinhas", "impl", "modo", "camera", "dpr"))
        grupos[chave].add(r["repeticao"])
    return sum(len(reps) for reps in grupos.values()), sum(len(reps) >= 5 for reps in grupos.values())


def filtrar(curvas, pista, n, impl):
    return [r for r in curvas if (r["pista"], r["bolinhas"], r["impl"], r["modo"], r["camera"], r["dpr"])
            == (pista, n, impl, "3d", "toda", 1)]


def faixa(curvas, campo, inicio, fim):
    por_rep = defaultdict(list)
    for r in curvas:
        if inicio <= r["segundo"] <= fim:
            por_rep[r["repeticao"]].append(r[campo]["media"])
    return median(mean(v) for v in por_rep.values()) if por_rep else None


def resumo(curvas, campo):
    if not curvas:
        return "—"
    piores = defaultdict(list)
    for r in curvas:
        if r["segundo"] > 0:
            piores[r["segundo"]].append(r[campo]["media"])
    segundo, pico = max(((s, median(v)) for s, v in piores.items()), key=lambda tupla: tupla[1])
    return f"{numero(faixa(curvas, campo, 1, 60))} / {numero(pico)} (s{segundo})"


def escrever_tabelas(curvas, pasta):
    amostras, grupos = cobertura(curvas)
    secoes = [
        "# Minuto da parede no Chromium",
        "",
        "Vista comparável da tabela: modo 3D, pista toda, DPR 1. Cada célula mostra "
        "média / pior segundo, em ms. A média é a mediana das médias por processo. "
        "O pior segundo é o maior valor das medianas das médias por segundo. "
        "As demais vistas estão nos JSON.",
        "",
        f"Cobertura registrada: {amostras} de 1.920 vistas por repetição, com "
        f"{grupos} de 384 combinações com cinco rodadas.",
    ]
    for titulo, campo in (("Física por passo", "fisica_ms"), ("Desenho por quadro", "desenho_ms")):
        secoes.extend(["", f"## {titulo}", "",
                      "| Pista | Bolinhas iniciais | Repetições a/b/c/d | a · 1 | b · 2 | c · ref. | d · 3 |",
                      "|---|---:|---|---|---|---|---|"])
        for pista in PISTAS:
            for n in (0, 200, 1000):
                colunas = [filtrar(curvas, pista, n, impl) for impl in IMPLEMENTACOES]
                reps = [len({r["repeticao"] for r in c}) for c in colunas]
                if any(reps):
                    valores = " | ".join(resumo(c, campo) for c in colunas)
                    secoes.append(f"| {pista} | {n} | {'/'.join(map(str, reps))} | {valores} |")

    secoes.extend(["", "## T0 na Maratona", "",
                  "Médias nos cinco segundos antes e depois. Desenho total e só faixa/rastro aparecem em colunas distintas.", "",
                  "| Bolinhas iniciais | Candidata | Assinatura | Física antes → depois | Desenho total antes → depois | "
                  "Só faixa/rastro depois | Só faixa/rastro s56–60 | Vivas em T0 | Mortes pela parede s1–5 |",
                  "|---:|---|---|---:|---:|---:|---:|---:|---:|"])
    for n in (0, 200, 1000):
        for impl, assinatura in zip(IMPLEMENTACOES, ("1", "2", "Referência", "3")):
            selecionadas = filtrar(curvas, "cima4", n, impl)
            if not selecionadas:
                continue
            fs, ds, ps = "fisica_ms", "desenho_ms", "desenho_parede_ms"
            vivas = median(r["vivas_no_inicio"] for r in selecionadas if r["segundo"] == 1)
            mortes = max(r["eliminadas_no_segundo"] for r in selecionadas if 1 <= r["segundo"] <= 5)
            intervalo = lambda c: f"{numero(faixa(selecionadas, c, -5, -1))} → {numero(faixa(selecionadas, c, 1, 5))}"
            secoes.append(f"| {n} | {impl} | {assinatura} | {intervalo(fs)} | {intervalo(ds)} | "
                          f"{numero(faixa(selecionadas, ps, 1, 5))} | {numero(faixa(selecionadas, ps, 56, 60))} | {vivas:g} | {mortes} |")
    (pasta / "tabelas.md").write_text("\n".join(secoes) + "\n")


def curvas_svg(curvas, pasta):
    dimensoes = (1100, 720)
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {dimensoes[0]} {dimensoes[1]}" '
           'role="img" aria-labelledby="titulo descricao">',
           '<title id="titulo">Cima4 · custo da parede durante um minuto</title>',
           '<desc id="descricao">Física e desenho da faixa e do rastro, com zero e mil bolinhas iniciais.</desc>',
           '<rect width="1100" height="720" fill="#fbfaf7"/>',
           '<g font-family="system-ui, sans-serif" fill="#20252f">',
           '<text x="38" y="43" font-size="25" font-weight="700">Cima4 · 5 s antes e 60 s com a parede</text>',
           '<text x="38" y="69" font-size="14">3D, pista toda, DPR 1 · p95 por segundo, mediana dos processos · eixo em ms (log1p)</text>',
           '</g>']
    for i, (impl, nome) in enumerate(zip(IMPLEMENTACOES, ("a  Projeção global", "b  Rastro inteiro", "c  Incremental", "d  Recorte global"))):
        x = 38 + 250 * i
        svg.append(f'<path d="M{x} 100h28" stroke="{CORES[impl]}" stroke-width="3"/>')
        svg.append(f'<text x="{x+36}" y="105" font-family="system-ui,sans-serif" font-size="14" fill="#20252f">{nome}</text>')

    for i, (campo, titulo) in enumerate((("fisica_ms", "Física"), ("desenho_parede_ms", "Só faixa e rastro"))):
        series = {}
        for n in (0, 1000):
            for impl in IMPLEMENTACOES:
                por_segundo = defaultdict(list)
                for r in filtrar(curvas, "cima4", n, impl):
                    por_segundo[r["segundo"]].append(r[campo]["p95"])
                series[n, impl] = {s: median(v) for s, v in por_segundo.items()}
        valores = [v for serie in series.values() for v in serie.values()]
        teto = max(1, max(valores, default=1) * 1.1)
        for j, n in enumerate((0, 1000)):
            x, y, w, h = 66 + j * 530, 157 + i * 284, 463, 206
            xp = lambda s: x + (s + 5) * w / 65
            yp = lambda ms: y + h * (1 - math.log1p(ms) / math.log1p(teto))
            svg.append(f'<text x="{x}" y="{y-16}" font-family="system-ui,sans-serif" font-weight="600" '
                       f'font-size="17" fill="#20252f">{titulo} · {n} bolinhas iniciais</text>')
            anterior = float("inf")
            for marca in (0, 0.1, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500):
                if marca > teto:
                    break
                linha = yp(marca)
                if anterior - linha < 15:
                    continue
                anterior = linha
                svg.append(f'<path d="M{x} {linha:.2f}h{w}" stroke="#dfdfd8"/>')
                svg.append(f'<text x="{x-8}" y="{linha+4:.2f}" text-anchor="end" font-family="system-ui,sans-serif" '
                           f'font-size="11" fill="#3d454f">{str(marca).replace(".", ",")}</text>')
            svg.append(f'<path d="M{xp(0):.2f} {y}v{h}" stroke="#656c77" stroke-dasharray="4 4"/>')
            for segundo in (-5, 0, 15, 30, 45, 60):
                legenda = "T0" if segundo == 0 else f"{segundo} s"
                svg.append(f'<text x="{xp(segundo):.2f}" y="{y+h+19}" text-anchor="middle" '
                           f'font-family="system-ui,sans-serif" font-size="11" fill="#3d454f">{legenda}</text>')
            for impl in IMPLEMENTACOES:
                dados = series[n, impl]
                pts = " ".join(f"{xp(s):.2f},{yp(v):.2f}" for s, v in sorted(dados.items()))
                svg.append(f'<polyline points="{pts}" fill="none" stroke="{CORES[impl]}" stroke-width="1.55"/>')
    svg.append("</svg>")
    (pasta / "curva-cima4.svg").write_text("\n".join(svg) + "\n")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("origem", type=Path)
    parser.add_argument("destino", type=Path)
    parser.add_argument("--exigir-completo", action="store_true")
    args = parser.parse_args()
    curvas, metadados = carregar(args.origem)
    if not curvas:
        raise SystemExit("Nenhuma rodada completa")
    if args.exigir_completo and cobertura(curvas) != (1920, 384):
        raise SystemExit(f"Cobertura incompleta: {cobertura(curvas)}")
    args.destino.mkdir(parents=True, exist_ok=True)
    for pista in PISTAS:
        linhas = [r for r in curvas if r["pista"] == pista]
        if linhas:
            (args.destino / f"curvas-{pista}.json").write_text(json.dumps(linhas, separators=(",", ":")) + "\n")
    (args.destino / "gpu.json").write_text(json.dumps(metadados, ensure_ascii=False, separators=(",", ":")) + "\n")
    escrever_tabelas(curvas, args.destino)
    curvas_svg(curvas, args.destino)
    print(f"{len(curvas)} registros por segundo, {len(metadados)} processos.")


if __name__ == "__main__":
    main()
