# Reaproveita o caminho do piso dos ladrilhos na queda

Na queda de blocos em 3D, refazer um ladrilho montava várias vezes o mesmo caminho do piso. O ladrilho agora guarda um `Path2D` para a lateral, o relevo, o material, a sombra e a máscara da rampa. A seleção da rampa continua válida enquanto os índices de parede forem os mesmos. A foto de um bloco usa um conjunto próprio de telas temporárias de rampa, para conservar as telas dos ladrilhos entre cortes.

A separação das telas veio da integração `59fd0f2` e o cache de piso e seleção veio da F31 (`59818f9`). A D1 (`5a789e8`) restaurou os contextos padrão na integração retirando `willReadFrequently`. A v2.7 e o PR 12 já usam esses contextos, acelerados com janela. Quando as duas mudanças são aplicadas, a F32 usa as mesmas 12 entradas que o PR 12 mantém por pista.

## Janela X11

Medi no surge em 05/12/2026, das 04h39 às 05h05, horário de Brasília. Chromium 157.0.8103.38 em janela X11 no Xvfb, RTX 4090 Laptop, ANGLE/Vulkan com Canvas 2D, rasterização e composição acelerados. Chromium nas CPUs 4–11 em um escopo de 4 GiB, Node 26.13.1 na CPU 2. A GPU foi compartilhada com a D2 em CPUs distintas durante a coleta com queda. O conferidor de física da frente teve prioridade reduzida na CPU 2 durante parte da matriz. As amostras registram o load antes e depois de cada tomada.

Foram 1.000 bolinhas em 3D, 1.280 × 720, DPR 1, 20 quadros de aquecimento e 180 quadros após o primeiro vencedor, com um desenho por passo em lotes. A câmera que segue aponta para a frente dos cortes a 0,55×. O agendador da bancada executou 13 cortes na Maratona e nove em Tudo Caro. No controle sem queda, a câmera perto percorre o mesmo trecho sem derrubar blocos. As três tomadas por versão alternam a ordem dentro de cada pista. O p95 mede o trabalho síncrono do desenho em ms.

Cada célula mostra a mediana dos três p95, com as três rodadas entre parênteses. A matriz preservou a assinatura e os eventos por cenário em todas as 96 tomadas. O load de 1, 5 e 15 minutos variou de 13,00–34,25 / 12,69–23,10 / 13,27–18,58. [Com queda](../janela/f32/queda.jsonl.gz) · [Sem queda](../janela/f32/normal.jsonl.gz)

| Pista | Vista | Queda | v2.7 | PR 12 | Piso | Juntos |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Maratona | toda | sim | 67,0 (67,0/75,6/51,4) | 45,7 (45,7/62,6/43,0) | 43,9 (38,2/44,0/43,9) | 26,5 (26,5/36,6/21,3) |
| Maratona | segue | sim | 11,9 (11,9/12,0/11,9) | 15,0 (8,3/15,0/15,4) | 9,5 (8,2/11,3/9,5) | 9,0 (7,6/13,2/9,0) |
| Tudo Caro | toda | sim | 64,5 (64,5/77,0/56,8) | 71,0 (82,0/61,2/71,0) | 55,0 (55,0/57,6/53,9) | 57,3 (41,3/58,7/57,3) |
| Tudo Caro | segue | sim | 18,8 (15,2/18,8/20,0) | 17,0 (17,0/16,8/20,9) | 21,3 (15,2/24,5/21,3) | 18,3 (21,4/18,3/17,7) |
| Maratona | toda | não | 24,0 (27,7/24,0/18,9) | 27,6 (30,2/22,5/27,6) | 28,8 (28,8/20,8/29,7) | 25,2 (25,2/17,0/30,8) |
| Maratona | segue | não | 6,0 (6,0/6,9/5,4) | 6,0 (5,1/8,0/6,0) | 5,2 (4,5/5,2/8,3) | 7,1 (7,1/4,3/8,1) |
| Tudo Caro | toda | não | 48,0 (28,4/51,7/48,0) | 36,1 (36,1/53,6/33,7) | 44,8 (44,8/49,6/32,5) | 41,5 (41,5/45,2/21,8) |
| Tudo Caro | segue | não | 14,5 (15,3/11,9/14,5) | 12,4 (12,4/14,7/8,4) | 15,2 (17,0/15,2/8,7) | 14,7 (14,7/15,9/14,0) |

Na Maratona inteira com queda, juntar os dois patches baixou o p95 de 45,7 para 26,5 ms frente ao PR 12, com ganho nos três pares. O primeiro corte baixou de 111,6 para 42,1 ms na mediana. Em Tudo Caro inteira, o p95 também baixou nos três pares frente ao PR 12. Seguindo a frente em Tudo Caro, a F32 isolada piorou em dois pares frente à v2.7. Juntos, os pares oscilaram frente à v2.7 e ao PR 12.

A proposta é acrescentar a F32 ao PR 12. As duas alterações mexem nas mesmas funções e a combinação teve o menor p95 na Maratona inteira em todas as rodadas. Na versão empilhada, o cache de seleção e de piso usa o mesmo limite de entradas do PR 12.

`pr/queda-piso` (`94d51fd`) tem um commit sobre a v2.7. `perf/queda-piso-sobre-rampa` (`1e349cc`) tem um commit sobre `0d429dc`. Os dois commits ficam no fork local.

### Repetição sem queda

Repeti três rodadas dos controles da Maratona e de Tudo Caro seguindo, das 05h30 às 05h38. A GPU foi compartilhada com a F33 em CPUs distintas. O p95 da combinação em Tudo Caro seguindo ficou 2,3 / 1,2 / 5,6 ms acima do PR 12 no primeiro lote. Na repetição, as diferenças foram −2,0 / +5,8 / −2,7 ms. Frente à v2.7, a combinação nessa vista teve dois pares mais lentos na repetição, por 3,2 e 4,6 ms. Na Maratona inteira, as diferenças da combinação frente à v2.7 foram +18,2 / +0,4 / +0,9 ms na repetição. A medição sem queda variou entre lotes e segue inconclusiva para liberar o patch. [Amostras da repetição](../janela/f32/controle-sem-queda.jsonl.gz)

| Pista | Vista | Queda | v2.7 | PR 12 | Piso | Juntos |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Maratona | toda | não | 18,9 (14,8/18,9/31,5) | 16,3 (16,3/21,3/13,1) | 21,8 (21,8/16,4/33,9) | 32,4 (33,0/19,3/32,4) |
| Maratona | segue | não | 7,4 (7,4/8,9/4,1) | 7,7 (8,0/7,7/5,5) | 5,3 (7,2/5,3/3,4) | 8,1 (8,1/5,5/8,9) |
| Tudo Caro | segue | não | 9,4 (9,4/9,3/9,6) | 10,6 (14,6/8,1/10,6) | 9,6 (16,0/7,6/9,6) | 12,6 (12,6/13,9/7,9) |

## Equivalência

O conferidor da `bancada-2.7` reproduziu as 43 referências, incluindo os 16 casos com queda. As quatro versões da matriz usam os mesmos módulos de física. [Conferidor e assinaturas](../janela/f32/fisica.log.gz)

A F21 reproduziu os 162 quadros da v2.7 em cada versão, incluindo tremor, fade e fim do fade. A bancada da queda usa relógio e câmera fracionária iguais, DPR 1 e 2 e orçamento de ladrilhos variável. Nos 260 quadros com queda por versão, RGBA, SHA-256 e ordem de cópia dos ladrilhos coincidiram, incluindo 661 cópias de ladrilhos velhos. [F21 isolada](../janela/f32/f21-candidata.log.gz) · [F21 conjunta](../janela/f32/f21-juntos.log.gz) · [Queda isolada](../janela/f32/pixels-queda-candidata.jsonl.gz) · [Queda conjunta](../janela/f32/pixels-queda-juntos.jsonl.gz)

Os 48 quadros sem queda de cada versão também coincidiram. O lançador de pixels retornou um erro de leitura do Bash após a última tomada, porque o arquivo recebeu a opção `controle` durante a execução. Conferi os dois relatórios da F21, os 32 casos extras e todos os hashes diretamente. O roteiro final passou em `bash -n`. [Sem queda isolada](../janela/f32/pixels-normal-candidata.jsonl.gz) · [Sem queda conjunta](../janela/f32/pixels-normal-juntos.jsonl.gz)

## Aplicação com outros PRs

O PR 12 (`47051c9`) e a versão dele reaplicada sobre a v2.7 (`0d429dc`) têm o mesmo `desenho.js`. O teste conjunto parte de `0d429dc` e preserva a atualização da rampa por região do PR 12. A F32 isolada guarda a seleção calculada pela v2.7, e sobre o PR 12 guarda a seleção que ele já calcula para rasterizar.

A checagem com `git merge-tree --write-tree` usa os heads do fork e o último registro local do vigia. O conflito da versão isolada com o PR 12 fica em `desenho.js`, nos pontos onde os dois mudam a rampa e a criação do ladrilho. `pr/desenho-cache` também conflita em `desenho.js` nas duas apresentações da F32. O PR das pás rápidas já conflita com a v2.7 em `fisica.js`. O head preparado em `r4/pas-rapidas` aplica limpo. O PR 15, obsoleto, conflita em `desenho.js`. As demais branches abertas do fork, incluindo `pr/queda-sombra`, aplicam limpo.

Nas duas apresentações, o merge é limpo com `pr/canhoes-fora`, `pr/caminhos-simples-queda`, `pr/fases-dos-turbos`, `pr/editor-setas`, `pr/testar-ciclo` e `pr/funis-js`. O PR 1 de ligação automática tem um conflito em `editor.js` que já existe com a v2.7. [Matriz de merges locais](../janela/f32/conflitos.tsv)

## Reprodução

```sh
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
pasta=bancada/janela/f32
"$pasta/rodar.sh" medir /tmp/f32-janela pr/queda-piso perf/queda-piso-sobre-rampa
"$pasta/rodar.sh" pixels /tmp/f32-pixels pr/queda-piso perf/queda-piso-sobre-rampa
"$pasta/rodar.sh" fisica /tmp/f32-fisica pr/queda-piso perf/queda-piso-sobre-rampa
python3 "$pasta/resumir.py" /tmp/f32-janela/{queda,normal}.jsonl
GUDE_CASOS='^cima4/1000/|^tudo-caro/1000/segue$' \
  "$pasta/rodar.sh" controle /tmp/f32-controle pr/queda-piso perf/queda-piso-sobre-rampa
python3 "$pasta/resumir.py" --controle /tmp/f32-controle/normal.jsonl
```

O roteiro usa o medidor da M3 (`4b13b147`), os casos e as referências de `bancada-2.7` (`d7d9966`). Headless é usado na comparação de pixels. Os hashes usam o mesmo relógio e câmera nos dois lados.
