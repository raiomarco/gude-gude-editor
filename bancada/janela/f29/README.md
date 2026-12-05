# F29 · Topos dos postes e canhões no Testar 3D

Base `0741412` (v2.7). Os dois patches foram medidos isoladamente. Os cenários vieram da auditoria A7 em `d9f9e10`.

O rascunho local `pr/canhoes-fora` (`fb3eb13`) difere de `3278ff8`, a revisão medida, só pelo comentário com o resultado em janela.

## Resultado em janela

**Canhões.** O p95 da principal caiu pelo menos 1 ms nos três pares em 22 dos 48 cenários. Foram 21 de 32 perto ou em arrasto, com redução mediana de 7,3 ms entre os 32. Em Tudo Caro, perto e em arrasto sem queda, houve ganho nos oito cenários, em ambos os DPRs e com 200 ou 1.000 bolinhas. A proporção de vsyncs perdidos melhorou em pelo menos 10 pontos nos três pares de cinco cenários. Nenhum cenário teve uma perda de pelo menos 1 ms na principal nos três pares.

| Tudo Caro, sem queda | Principal p95 (ms) | rAF p95 (ms) | Vsync perdido |
| --- | ---: | ---: | ---: |
| 200, perto, DPR 1 | 19,0 → 2,6 | 16,8 → 16,8 | 0,0% → 0,0% |
| 1.000, arrasto, DPR 1 | 22,9 → 8,2 | 33,4 → 16,8 | 13,3% → 0,0% |
| 1.000, perto, DPR 2 | 24,3 → 11,8 | 33,3 → 16,7 | 13,3% → 0,0% |

**Topos.** O recorte geométrico omitiu zero topos na vista toda sem queda nos dois DPRs. Os 2.065 da Maratona e os 2.070 de Tudo Caro estavam dentro do canvas. Na Maratona inteira com 1.000 bolinhas, o p95 da principal foi de 23,4 → 27,0 ms no DPR 1 e de 39,6 → 36,9 ms no DPR 2, com sinais mistos nos pares. Na matriz inteira, houve quatro ganhos e cinco perdas consistentes na principal. O recorte fica no spike. O ganho do pacote da A7 nessa etapa incluía o descarte dependente da amostragem do Chromium.

O perfil instrumentado de oito cenários confirmou a concentração do custo. Na Maratona inteira com 1.000, o p95 dos topos na v2.7 foi de 15,3 ms no DPR 1 e 17,2 ms no DPR 2. Em Tudo Caro com 1.000 em arrasto sem queda, o p95 dos corpos dos canhões foi de 18,2 → 0,0 ms no DPR 1 e 14,6 → 0,0 ms no DPR 2. Para as marcas do pouso, foi de 1,6 → 0,0 ms e 1,2 → 0,0 ms. Os rotores ficaram entre 0,7 e 1,3 ms de p95 na v2.7 dos cenários perfilados. O patch mantém o caminho dos rotores.

## Como repetir

Execute da raiz da branch da F29, no surge. A pasta de saída pode ser temporária. O roteiro extrai do Git a bancada A7 e serve os módulos do jogo diretamente dos commits locais. Os pedidos do navegador ficam em localhost.

```bash
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
saida=$(mktemp -d)
postes=d12bf40
canhoes=fb3eb13
juntos=bceb77e

bancada/janela/f29/rodar.sh "$saida/janela" --postes "$postes" --canhoes "$canhoes" \
  --repeticoes 3 --quadros 30 > "$saida/janela.jsonl"
python3 bancada/janela/f29/resumir.py janela "$saida/janela.jsonl"

bancada/janela/f29/rodar.sh "$saida/perfil" --canhoes "$canhoes" --perfil --repeticoes 1 --quadros 30 \
  --filtro '^(cima4/1000/3d/[12]/toda/normal|tudo-caro/1000/3d/[12]/arrasto/(normal|queda)|tudo-caro/200/3d/[12]/perto/normal)$' \
  > "$saida/perfil.jsonl"
python3 bancada/janela/f29/resumir.py perfil "$saida/perfil.jsonl"

bancada/janela/f29/rodar.sh "$saida/pixels" --postes "$postes" --canhoes "$canhoes" \
  --prova --repeticoes 1 --quadros 30 > "$saida/pixels.jsonl"
bancada/janela/f29/rodar.sh "$saida/bordas" --postes "$postes" --canhoes "$canhoes" --juntos "$juntos" \
  --prova --repeticoes 1 --quadros 32 \
  --filtro '^(cima4|tudo-caro)/200/3d/[12]/borda/(normal|queda)$' > "$saida/bordas.jsonl"
bancada/janela/f29/rodar.sh "$saida/voos" --postes "$postes" --canhoes "$canhoes" --juntos "$juntos" \
  --suplementar --prova --repeticoes 1 --quadros 32 \
  --filtro '^canhoes-cruzados/200/3d/[12]/(toda|perto|arrasto)/(normal|queda)$' > "$saida/voos.jsonl"
python3 bancada/janela/f29/resumir.py pixels "$saida/pixels.jsonl" "$saida/bordas.jsonl" "$saida/voos.jsonl"

bancada/janela/f29/fisica.sh "$saida/fisica" 0741412 "$postes" "$canhoes" "$juntos" > "$saida/fisica.log"
taskset -c 2 node bancada/janela/f29/geometria.mjs "$saida/janela.jsonl" "$saida/fisica/0741412" "$saida/janela"
```

## Protocolo

A/B em 05/12/2026 no surge, Chromium 157.0.8103.38, Node 26.13.1. Janela X11 em Xvfb de 2.800 × 1.800 × 24, viewport de 1.280 × 720 CSS. RTX 4090 Laptop confirmada via ANGLE/Vulkan, Canvas 2D e composição acelerados. Chromium e processo GPU nas CPUs 4–11 em escopo systemd de 4 GiB efetivos. Node na CPU 2. A GPU foi compartilhada com a F31 durante parte das tomadas.

Foram 48 cenários em 3D (duas pistas, 200/1.000 bolinhas, DPR 1/2, toda/perto/arrasto, queda sintética ligada/desligada). Após 12 quadros de aquecimento, medimos 30 por tomada. Cada par usa uma tomada da v2.7 compartilhada pelos dois patches. A ordem foi base–postes–canhões ou canhões–postes–base, invertida a cada cenário e repetição. O replay do quadro de produção reaplica as posições e os eventos da física. A tomada confere a assinatura, a pose, o número de bolinhas vivas e os cortes de cada lado.

As tomadas válidas vão de 03h18 a 03h52 de Brasília, com load de um minuto entre 7,61 e 34,60. A sessão inicial terminou com SIGTERM. Repetimos na mesma ordem o último grupo inteiro da terceira rodada (Tudo Caro, DPR 2, 1.000 bolinhas) e usamos só as tomadas completas desse grupo na matriz.

O p95 da principal inclui a aplicação do replay e o desenho síncrono. O p95 de rAF mede de um callback ao próximo, com raster e composição seguindo o fluxo do navegador. Vsync perdido é a proporção de intervalos acima de 20 ms, pela convenção da A7. A matriz mostra medianas dos três p95 por cenário e diferenças dentro de cada par. Consideramos ganho ou perda consistente com a mesma direção nos três pares e margem de pelo menos 1 ms na principal ou 10 pontos percentuais nos vsyncs.

A prova de pixels usa o Chromium headless, o relógio fixado e SHA-256 sobre o RGBA de cada quadro medido. A câmera de borda percorre as quatro bordas do canvas com posições fracionárias, com e sem tremor. Canhões Cruzados sem queda começa no primeiro tiro. O conferidor de `bancada-2.7` compara as referências de física já validadas da v2.5, em 43 casos com semente fixa, incluindo 16 com queda.

Cada patch reproduziu os 2.080 quadros da v2.7. A matriz principal cobre 1.440, a varredura das quatro bordas cobre 256 e Canhões Cruzados cobre 384, todos com bolinhas disparadas em voo. Os 640 quadros complementares também coincidiram com os dois patches juntos. O conferidor reproduziu os 43 casos na v2.7, nos dois patches isolados e nos dois juntos.

## Aplicação junto dos PRs existentes

`git merge-tree --write-tree` mesclou os dois patches com as 13 revisões listadas em `bancada-2.7:bancada/provas-0741412/prs.tsv` e com as referências locais dos heads correspondentes. `pr/desenho-cache` (`0ec5ed5` no fork local, `c772c8a` na prova) também mexe em `desenho.js`, em trechos distintos. O merge dos próprios patches da F29 também é limpo. Entre os outros `pr/*` locais, `pr/pas-rapidas` e `pr/queda-ladrilhos` já conflitam com a v2.7 pura, em `fisica.js` e `desenho.js` respectivamente.

## Evidência

- [Matriz completa](matriz.md) e [quadros das tomadas](janela.jsonl.gz).
- [Perfil por parte](perfil.md), [amostras do perfil](perfil.jsonl.gz) e [contagem geométrica](geometria.log).
- Pixels na [matriz](pixels.jsonl.gz), nas [bordas](bordas.jsonl.gz) e nos [canhões cruzados](voos.jsonl.gz). [Saída do conferidor de física](fisica.log).
