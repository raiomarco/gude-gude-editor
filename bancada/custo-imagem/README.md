# F48 · O cache da rampa preservou os pixels e ficou dentro do A/A

O protótipo teve 0/464 quadros RGBA diferentes e física igual. Na Maratona inteira, o efeito contra `8203efb` ficou dentro do A/A nos quatro perfis.

A referência visual e física é a v2.7 (`0741412`). A comparação de tempo usa a `otimizado-2.7` corrigida (`8203efb`) e a v2.7. `96ccda2` identifica a época em que a otimizada ainda mudava pixels.

## De onde veio o custo

**Topos dos postes.** A v2.7 desenha um adesivo com gradiente radial e anel para cada poste selecionado. Ela compõe cada `drawImage` diretamente sobre o que já está na tela. Na queda, a posição acompanha o tremor e o `globalAlpha` acompanha o desaparecimento. Um destino menor que um pixel ainda pode cobrir parte dele sem incluir o seu centro. Onde duas coberturas coincidem, `source-over` aplica o alfa de cada chamada em ordem. `9f7345a` restaurou essas chamadas. `6245a62` já tornou o adesivo imutável com `ImageBitmap`. A F45 mediu **+24,1%** ao restaurar os topos na Maratona inteira em RTX/DPR 1 e **+2,7%** em DPR 2.

**Pontas da rampa.** A v2.7 desenha os traços sobre branco. Para cada linha selecionada que esmaece, reinicia uma camada branca inteira, desenha os traços em `darken`, passa um gradiente branco `source-over` e copia a camada inteira para a rampa em `darken`. Em seguida, recorta pelo piso com `destination-in` e aplica a rampa no ladrilho com `multiply`. A otimizada antiga recortava a cópia da ponta e atualizava regiões de uma rampa anterior. A F44 isolou diferenças com a cópia recortada e com a atualização parcial. `976413b` restaurou a composição inteira a partir da seleção das paredes. A F45 mediu **+19,1%** em RTX/DPR 1 e **+6,9%** em DPR 2. O `8203efb` já reutiliza os caminhos e conserva a camada mesmo quando uma ponta selecionada vem sem traços.

As fontes locais são `0d13bae:bancada/imagem-gpu/README.md` (F44) e `8dc8a6a:bancada/prs-corrigidos/README.md` (F45). Na soma das três cenas da F45, `8203efb` custou 32,2% a mais em DPR 1 e 7,9% a mais em DPR 2 que `96ccda2`.

## Experimentos

1. **Reusar o raster inteiro da rampa.** Foi o primeiro teste. O cache usa a chave de ladrilho (`k|i|j`), que determina as dimensões e a transformação. Mantém referências à seleção ordenada e ao caminho do piso. Se uma delas muda, recompõe toda a rampa, preservando a sequência de desenho. Guarda até doze superfícies de 520 × 520 por pista, cerca de 12,4 MiB de RGBA antes de contar cópias internas do navegador. As fotos da queda seguem pelo caminho original.
2. **Reusar uma camada branca inteira.** Com zero traço na camada, ou com todas as caixas dos traços fora da tela, o branco do gradiente incide sobre branco. O protótipo mantém uma cópia inteira `darken` na mesma posição da sequência. As caixas levam em conta traços de ponta e junção redondas, recuo dos extremos, escala e uma margem na tela. As sondas adicionais reaproveitam só camadas sem traços ou só os objetos `CanvasGradient`, preservando as operações de composição.
3. **Agrupar os topos.** A sonda compara `fill` separado com um `fill` de dois subpaths e `drawImage` direto com uma camada transparente pré-composta. Inclui destinos disjuntos, um caso sem centro de pixel no destino e uma variante do renderizador que reutiliza os comandos dos postes estáticos e conserva os `drawImage` na tela.

## Protocolo

Cima4 é o identificador da pista oficial **Maratona** em `0741412`. Há dois roteiros para ela, um de pista inteira e outro com zoom e arrasto, e um roteiro independente para Tudo Caro. A fita vem da bancada determinística da F40/F43, com as mesmas poses, relógio e transformação para todas as versões. A prova inclui quadros de aquecimento, câmera parada, zoom, arrasto, tremor, cortes de blocos e fade.

O navegador é o Chromium 159.0.8154.6 em X11, em um escopo de 4 GiB. O perfil acelerado usou a RTX 4090 Laptop, driver NVIDIA 620.70.6 e ANGLE Vulkan 1.4.357. O CDP confere Canvas 2D, rasterização e GPU de cada perfil. A leitura RGBA usa uma segunda superfície por cópia 1:1 e SHA-256 por quadro. O teste físico abre simulações independentes com a mesma semente, compara posições, velocidades, eventos, checkpoints de 30 passos e assinatura final.

A bancada alterna a ordem de duas instâncias independentes de `8203efb`, v2.7 e as sondas. Fixa o relógio orçamentário do desenhador e mede o desenho mais a leitura síncrona de um pixel. O tempo é a mediana de cinco totais pareados. A/A é a maior diferença relativa entre as duas instâncias de `8203efb` no total de uma rodada. A prova de pixels e a medição são tomadas separadas.

## A composição dos topos muda pixels mesmo sem sobreposição

No software, dois preenchimentos idênticos sobre o pixel (10, 10) deram alfa **197**. Um único `fill()` com os dois subpaths deu **133**. O `fill` rasteriza a cobertura do caminho uma vez. Os preenchimentos separados acumulam alfa. Na RTX, o mesmo teste deu 185 e 127, respectivamente.

A pré-composição em uma camada transparente mudou **1.116 pixels em DPR 1** e **4.548 em DPR 2** na sonda com sobreposição. Na sonda com destinos disjuntos, ainda mudou **221** e **907** pixels. O resultado é compatível com a quantização do raster intermediário antes da composição final. No editor 3D, a variante que efetivamente ativou a camada na Maratona divergiu em todos os quadros das duas sondas em software/DPR 1, **26/26** na Maratona e **24/24** em Tudo Caro. A variante restrita a todos os postes subpixel ficou inativa nessa amostra, então a igualdade dela ali não valida o cache. Na RTX a sobreposição mudou 628 pixels em DPR 1 e 2.603 em DPR 2. A sonda isolada sem centro deu zero diferença, enquanto a F44 mediu 20/20 quadros divergentes ao aplicar essa regra aos postes de Tudo Caro na RTX.

## A física coincidiu em simulações independentes

O conferidor padrão bateu os quatro casos tanto em `8203efb` quanto em `c8ab109`. A prova adicional bateu **108 estados por versão** em três replays independentes. Os replays fizeram três cortes na Maratona com 1.000 bolinhas, três na Maratona com 200 e quatro em Tudo Caro com 1.000. Conferiram também as grades em cada corte e as assinaturas `b33c1759`, `e28fcc9a` e `c55af119`.

O cache da rampa acertou **17 vezes** na sonda que marcou os ladrilhos como velhos em quadros predefinidos. Foram **0/26** diferenças no software/DPR 1, inclusive nos quadros que exercitaram o reuso. Nas duas fitas curtas normais dessa sonda, foram **zero acertos** em cada DPR. O cache principal do próprio ladrilho já evita a maior parte das recomposições.

## Resultado em software

O cache inteiro da rampa passou com **0/116 quadros diferentes por DPR**, comparado à v2.7. Cada perfil fez 28 quadros da Maratona inteira, 40 da Maratona em gesto e 48 de Tudo Caro em gesto. A cópia A/A da v2.7 e a `8203efb` também deram 0/116 em ambos os perfis. O controle em outro processo repetiu os primeiros 12 quadros sem diferença por DPR.

Na Maratona inteira, os três protótipos medidos ficaram dentro do A/A. Valores positivos são reduções de tempo. Os tempos são as medianas em ms por quadro e os percentuais vêm dos pares de cada rodada.

| DPR | v2.7 | `8203efb` | Cache da rampa | Ganho vs. `8203efb` | Ganho vs. v2.7 | A/A |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 145,21 | 135,52 | 132,63 | +1,0% | +6,9% | 7,6% |
| 2 | 189,03 | 183,69 | 187,53 | +0,1% | +3,5% | 6,4% |

A troca de camadas por branco com teste de caixa deu +0,1% (DPR 1) e −1,3% (DPR 2). Reutilizar os comandos estáticos dos postes deu +1,2% e −0,1%. Ambos preservaram os hashes RGBA nos 56 quadros das sondas curtas por DPR. A troca por branco foi acionada em 7 camadas de Tudo Caro em DPR 1 e 10 em DPR 2, com zero acionamentos na Maratona curta.

Em outra série de cinco rodadas em DPR 1, guardar os `CanvasGradient` deu +0,7% e guardar o adesivo já resolvido por poste e evitar a escrita redundante em `globalAlpha` deu +1,1%. O A/A foi 6,0%. As duas sondas passaram com 0/50 quadros diferentes por DPR, incluindo a Maratona com redesenho forçado.

## Resultado na RTX

A prova repetiu os mesmos 116 quadros por DPR. O A/A em outro processo repetiu os primeiros 12 quadros sem diferença em cada DPR. Os redesenhos forçados exercitaram 17 acertos em DPR 1 e 10 em DPR 2, com 0/26 quadros diferentes por DPR. O controle A/A, a `8203efb` e o `c8ab109` deram 0/116 em cada perfil. As tentativas interrompidas pela retomada da F47 foram descartadas. A primeira fita completa e a série retomada usaram a RTX sem outra tomada de GPU da F47.

| DPR | v2.7 | `8203efb` | Cache da rampa | Ganho vs. `8203efb` | Ganho vs. v2.7 | A/A |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 76,84 | 67,22 | 70,29 | −0,7% | +8,7% | 9,9% |
| 2 | 49,94 | 47,94 | 46,25 | +0,7% | +9,1% | 3,8% |

O cache venceu 2/5 rodadas em DPR 1 e 3/5 em DPR 2. O delta contra v2.7 inclui o trabalho que já estava em `8203efb`. As diferenças de tempo valem dentro de cada perfil.

As alternativas também ficaram dentro do A/A na Maratona inteira. Reusar os adesivos por poste deu +2,5% em DPR 1 e +0,6% em DPR 2. Guardar os gradientes deu 0,0% e +0,4%. Trocar as camadas pelas caixas deu −2,6% e −0,2% na Maratona, onde a sonda curta não acionou a troca. O A/A dessa série foi 7,4% e 11,5%. Os gradientes e os adesivos passaram com 0/50 diferenças por DPR nas sondas.

Em Tudo Caro, onde a caixa branca foi acionada, a série separada em RTX/DPR 1 deu +1,8% em 3/5 rodadas, com A/A de 16,4%. Foram 20 quadros medidos com 1.000 bolinhas, zoom, arrasto e cortes.

## Destino do protótipo

A evidência sustenta manter os protótipos em `spike/custo-imagem`. O cache inteiro traz o custo de memória e os mecanismos de chave e seleção do fork, que precisariam ser portados junto para `0741412`. Guardar os gradientes ou os adesivos cabe em uma alteração pequena sobre a v2.7. O ganho medido dessas alterações ficou dentro do A/A, então elas ficam como sondas no pacote de evidências.

## Reprodução

O [pacote de evidências](evidencias.tar.gz) contém os hashes por quadro, as rodadas de tempo, a prova física, as sondas e o código para reconstruir a bancada sobre os objetos Git locais. `dados/variantes.sha256` identifica os módulos usados nas sondas. A prova em software usou o mesmo módulo `desenho.js` de `c8ab109` byte a byte.

A partir do checkout local do fork, com Chromium e `playwright-core` disponíveis.

```bash
pasta_f48=$(mktemp -d /tmp/gude-f48-repro.XXXXXX)
tar -xzf bancada/custo-imagem/evidencias.tar.gz -C "$pasta_f48"
"$pasta_f48/reproducao/preparar.sh" "$PWD"
python3 -I "$pasta_f48/verificar-f48.py" "$pasta_f48/dados"
python3 -I "$pasta_f48/resumir-f48.py" "$pasta_f48"/dados/tempo*.jsonl

systemd-run --user --unit=gude-f48-repro-software --collect --working-directory="$PWD" \
  "$pasta_f48/series.sh" software

systemd-run --user --unit=gude-f48-repro-rtx --collect --working-directory="$PWD" \
  "$pasta_f48/series.sh" rtx
```

A série em software usa CPUs 20–27 e fixa o renderizador na CPU 24 para tempo. A série RTX usa 4–11 e fixa na CPU 8. O Node usa a CPU 28. Os scripts de conferência física usam os mesmos módulos e sementes em simulações separadas.
