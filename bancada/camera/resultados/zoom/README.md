# A rampa domina o pico do zoom, e o recorte fica na bancada

O perfil da F26 cobre Maratona e Longa, com 1.000 bolinhas no 3D, DPR 1 e 2, com e sem queda. São 1.792 quadros da roda na líder e da pinça, com eventos reais do Testar. O tempo de geração inclui o da rampa. Veja o [pico por caso](perfil.md), o [pico nas trocas de degrau](trocas.md) e os [tempos de cada quadro](perfil.jsonl.gz).

## O que acontece no quadro

- No pior quadro da roda na Maratona sem queda, DPR 1, abrir o zoom no degrau −4 criou dois ladrilhos no −5. Dos **299,5 ms**, **257,8 ms** foram para gerar os dois, incluindo **239,2 ms** de rampa. As cópias para a tela somaram **20,6 ms**, os turbos **4,1 ms** e o atlas ficou abaixo da resolução do relógio. O pico veio dentro do degrau −4. A própria transição de nível mais cara nesse percurso levou **65,9 ms**.
- Na pinça da Maratona em DPR 1, sem queda, os dois ladrilhos do −4 no quadro do degrau −3 levaram **120,0 ms** de **151,6 ms**. A rampa respondeu por **112,0 ms** e as cópias por **21,5 ms**. A transição mais cara da pinça da Longa em DPR 1 foi a entrada no −3, de **156,4 ms**, com **134,7 ms** para gerar os dois ladrilhos.
- Na Longa sem queda, DPR 2, a transição ao −4 levou **513,2 ms**. Dos quatro ladrilhos gerados, dois eram do −5 e dois do −6. A geração levou **480,9 ms**, dos quais **357,4 ms** na rampa. Quatro entradas saíram pelo limite do cache.
- Em movimento, a cota normal cobre até dois ladrilhos de metade da resolução (`k−1`). Quando os anteriores e os filhos mais nítidos deixam uma região sem cobertura, o desenho cria o de um quarto (`k−2`) mesmo com a cota zerada. A Longa em DPR 2 com queda chegou a **12** ladrilhos desse tipo no mesmo quadro, somando **206,2 ms** de geração. O cache de 96 entradas conserva os degraus anteriores até expulsar por uso. A queda também marca entradas próximas como velhas e remove entradas distantes atingidas pelo corte.
- O atlas segue o tamanho inteiro da bolinha em pixels. O turbo segue degraus próprios de 1,08 e gera fases sob demanda. Na v2.0 o atlas teve p95 de **6,5 ms** e máximo de **16,2 ms**. Os turbos tiveram p95 de **2,5 ms** e máximo de **38,4 ms**. Esses valores incluem todos os 896 quadros instrumentados da v2.0.

## Ensaios

Na primeira rodada de recorte da máscara, o último `drawImage` da rampa concentrava boa parte do tempo síncrono. Essa chamada também pode pagar rasterização enfileirada pelos traços anteriores. Nas telas dos ladrilhos, o recorte mantém a transformação original e limita as duas cópias finais ao retângulo com cobertura do piso e da beirada.

O ensaio com telas menores para as pontas **muda o visual**. Na Maratona em DPR 1 sem queda, reduziu o pico da roda de **176,2 para 145,5 ms** e da pinça de **158,9 para 110,6 ms**, com **125 de 137 quadros diferentes**. Trocar a composição das pontas isoladas por `source-over` também alterou 125 quadros.

Aplicar rasterização em CPU às telas auxiliares ou ao ladrilho inteiro passou nos 137 quadros, com pico maior em roda e pinça nas respectivas sondagens. Limpar somente o retângulo das pontas também passou nos 137 quadros e teve resultado misto. O recorte da máscara passou nos 137 quadros e levou o pico instrumentado da roda de **289,6 para 236,5 ms**, em uma passagem sobre a árvore da F25.

Pôr o ladrilho e as telas auxiliares na CPU juntos também elevou os tempos. Em dois pares da Maratona sem queda, DPR 1, a mediana dos picos da roda foi de **185,8 para 192,3 ms** e o p95, de **56,2 para 61,1 ms**. Na pinça, os picos foram de **117,8 para 123,6 ms** e o p95, de **101,8 para 107,5 ms**.

O recorte apenas da cópia final também passou em 137 quadros e teve pico de **185,8 → 186,7 ms** na roda e **131,8 → 213,6 ms** na pinça. Reduzir as dimensões da camada da rampa, incluindo a máscara, **mudou 123 de 137 quadros**.

Os [quadros das sondagens](sondagens.jsonl.gz) trazem o parâmetro usado no cabeçalho de cada ensaio e identificam cada teste no campo `ensaio`.

## Matriz de desempenho e RGBA

O recorte reduziu o pico da roda em **5 de 8 condições**, com mudança mediana de **−1,3%**. O p95 da roda subiu nas **8 condições**, na mediana **8,0%**. Na pinça, o pico subiu em **6 de 8**. A versão combinada com a queda melhorou o pico da roda em **6 de 8** contra a pilha da queda sozinha. Na Longa em DPR 2 com queda, ele subiu de **566,3 para 749,4 ms** nessa mesma comparação.

Foram **160 rodadas** com **7.360 quadros** no surge, em Chromium 157.0.8103.38 com ANGLE/Vulkan e RTX 4090 Laptop. A [matriz por roteiro](matriz.md) traz pico, p95, p99, total acima de 16,7 ms e as faixas de carga. Os [registros da matriz](matriz.jsonl.gz) incluem os tempos de cada quadro.

| Variante | Commit |
| --- | --- |
| v2.0 | `6e572f1` |
| Recorte das pontas e da máscara, somente em `desenho.js` | `8aaf6c9` |
| Integração dos três PRs da queda em `exp/queda-rampa` | `4c0ac7b` |
| Recorte aplicado à integração da queda | `0fca443` |

O replay usa as poses gravadas nos cinco gestos da F25, em sequência, com 10 quadros de aquecimento por roteiro. O medidor verifica passo e número de blocos caídos contra a gravação. Dessa forma o tempo do desenho e o intervalo entre RAFs ficam sem a sobrecarga de enviar um evento do Playwright a cada quadro. Os pares alternam a ordem das quatro versões a cada condição.

O pico no meio do gesto pula as pausas e o primeiro quadro de cada trecho. Os percentis e o total acima de 16,7 ms incluem todo o roteiro após o aquecimento.

Para o RGBA, a bancada usa o relógio lógico de 60 Hz da F25 e alterna leituras em torno dos limites de 4 e 8 ms. A prova compara cada par de quadros, incluindo o aquecimento, na mesma pose, passo, degrau e contagem de blocos caídos.

A candidata isolada e a combinada repetiram, cada uma, os **2.240 quadros RGBA** da v2.0, incluindo as oito condições e os cinco roteiros. [Isolada](rgba-candidata.jsonl.gz) · [Combinada](rgba-combinada.jsonl.gz)

A isolada deu **IGUAL nos 42 casos** do conferidor da `bancada-2.0-queda`, incluindo 16 com queda. A combinada repetiu os **8 casos oficiais** nesta rodada e herda a prova completa de 42 casos da F23 (`cb94c2d`). O único módulo JavaScript diferente entre a F23 e a combinada é `desenho.js`. [Conferidor e comparação dos módulos](fisica.txt)

O teste local de merge dos 15 PRs acusou conflitos com `pr/queda-ladrilhos` e `pr/queda-rampa`, ambos em `desenho.js`. [Refs e saída do Git](merge-15.txt)

## Como reproduzir

Use o [wrapper de carga](../../carga.sh) com o [wrapper do Chromium](../../chromium.sh). O primeiro fixa Node na CPU 18. O segundo põe Chromium nas CPUs 16–17 com escopo de 4 GiB. O [medidor](../../medir.mjs) ativa ANGLE/Vulkan e guarda as médias de carga de 1, 5 e 15 minutos.

```sh
GUDE_FRENTE=f26 bancada/camera/carga.sh bancada/camera/medir.mjs \
  --sequencia --compacta --degrau --bolinhas 1000 --modos 3d \
  --roteiros zoom,pinca --versoes v2=6e572f1,queda=4c0ac7b > perfil.jsonl
python3 bancada/camera/resumir-zoom.py --perfil perfil.jsonl
```

Para cronometrar o replay, use os quatro commits ensaiados. Para a prova de pixels substitua a lista de versões por `v2=6e572f1,candidata=8aaf6c9` ou `v2=6e572f1,combinada=0fca443` e acrescente `--pixels --cota-variavel`.

```sh
GUDE_FRENTE=f26 bancada/camera/carga.sh bancada/camera/medir.mjs \
  --sequencia --compacta --replay-f25 --bolinhas 1000 --modos 3d \
  --roteiros pan,zoom,pinca,vai-volta,toda \
  --versoes v2=6e572f1,candidata=8aaf6c9,queda=4c0ac7b,combinada=0fca443 \
  > matriz.jsonl
python3 bancada/camera/resumir-zoom.py matriz.jsonl
```

Para a física, exporte o commit medido com `git archive` e passe a pasta ao [conferidor](../../../conferir.mjs) com as quatro referências da `bancada-2.0-queda`.

```sh
git archive 8aaf6c9 | tar -x -C DIRETORIO_DA_CANDIDATA
for ref in bancada/referencia-6e572f1{,-extra,-estresse,-queda}.json; do
  GUDE_FRENTE=f26 bancada/camera/carga.sh bancada/conferir.mjs comparar DIRETORIO_DA_CANDIDATA "$ref"
done
```

Os [ensaios de rasterização](../../degrau.mjs) alteram só o alias `exp` no navegador. Por exemplo, para repetir a prova que detectou os pixels que mudam nas telas menores.

```sh
GUDE_FRENTE=f26 bancada/camera/carga.sh bancada/camera/medir.mjs \
  --sequencia --compacta --bolinhas 1000 --pistas cima4 --modos 3d \
  --dpr 1 --queda 0 --roteiros zoom,pinca --versoes v2=919989a,exp=919989a \
  --raster pontas-menores --pixels --cota-variavel
```
