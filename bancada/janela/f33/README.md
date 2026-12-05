# F33 — Caminhos do simples e fases dos turbos

As cinco séries em janela somaram 240 tomadas e 10.080 quadros. Nenhuma linha teve perda repetida pelas margens da D2. Nos casos mistos, a matriz mantém os valores de cada métrica e os arquivos preservam os três pares. [Matriz e vereditos](matriz.md).

## Caminhos do simples

O candidato da D2 montava a árvore inteira no primeiro corte e invalidava parte dela no mesmo quadro. Montar a árvore já com o corte aplicado reduziu o trabalho, mas ainda deixou uma piora repetida em Maratona de perto com DPR 2. O preparo passou a adiantar folhas em intervalos ociosos de até 2 ms, com no máximo 128 peças por folha. Na hora do corte, o pintor termina as folhas sobreviventes que ainda faltarem e preserva a ordem do desenho.

No perfil em janela em Maratona de perto, o primeiro corte passou de 22,0 para 16,9 ms em DPR 1 e de 15,1 para 11,0 ms em DPR 2, comparando `20ef72f` com `b9a55de`. Na matriz contra a v2.7, o p95 da principal baixou nos oito cenários com queda. Em Tudo Caro de perto, DPR 1, a mediana passou de 57,3 para 12,3 ms. Em Maratona de perto, DPR 2, o primeiro corte passou de 11,8 para 9,4 ms e melhorou nos três pares. Em DPR 1, o primeiro corte ficou misto nas duas séries da matriz. [Tempos por quadro](dados/) · [Matriz](matriz.md).

## Fases dos turbos

Em Tudo Caro inteira com queda em DPR 2, as trocas de fase continuaram mais rápidas no perfil original, mas os picos da principal também apareceram fora das trocas. Em Maratona, nos quadros 5 e 6, o cache das fases somou 392 pixels e gerou zero fases. Os picos coincidiram com o redesenho da plataforma, a rampa e os topos dos postes. O trace marcou zero leituras de pixels.

Separar as telas temporárias da foto das usadas pelos ladrilhos evitou a alternância de dimensões, mas o primeiro corte ainda perdeu nos três pares em Maratona inteira com queda em DPR 2. Compartilhar o mesmo contorno entre o relevo, o piso e a máscara da rampa reduziu o primeiro corte de 62,7 para 37,4 ms em uma sonda de três pares. No perfil `b8f7672` → `188083a`, a criação de telas da rampa passou de quatro para duas no primeiro corte, e o trecho de piso e relevo caiu de 11,3 para 3,8 ms. O tempo total desse quadro instrumentado variou de 50,1 para 64,5 ms, com aumento na rampa e em outras partes. A matriz desse candidato encontrou uma perda repetida em Tudo Caro inteira **sem** queda em DPR 2, nos intervalos de rAF acima de 20 ms.

O último ajuste mantém a seleção de peças em cache, consulta esse recorte só quando vai gerar uma fase e aplica o contorno pela API de caminho corrente do Canvas. Na sonda em Tudo Caro inteira, DPR 2, a proporção de intervalos acima de 20 ms sem queda passou de 38,1% para 33,3%, com variação abaixo da margem da D2 nos três pares. Com queda, o p95 da principal passou de 32,6 para 31,0 ms e melhorou nos três pares. No controle A/A da cena sem queda, a variação dos intervalos com perda foi de −21,4 a +7,1 pontos percentuais. [Sondas e perfis](dados/).

Na matriz final, em Tudo Caro inteira com queda, DPR 2, o p95 da principal passou de 36,6 para 39,4 ms, com pares mistos. O primeiro corte também ficou misto nessa série, com mediana de 26,3 para 45,1 ms. Considerando também a sonda do mesmo commit, a mediana dos seis p95 passou de 34,6 para 31,9 ms. Sem queda, a proporção de intervalos acima de 20 ms empatou na matriz e na sonda, pelas margens da D2. [Pares por quadro](dados/) · [Matriz](matriz.md).

No perfil final em Tudo Caro inteira, DPR 2, gerar a fase dos 18 turbos no quadro 7 passou de 8,5 para 1,1 ms sem queda e de 12,0 para 0,5 ms com queda. No quadro 29, a geração passou de 12,7 para 2,0 ms sem queda e de 11,6 para 0,7 ms com queda, com 17 fases nesse último caso. As dimensões das fases e a contagem de fases em cada quadro coincidiram. [Perfil por quadro](dados/perfil-turbos-final.jsonl.gz).

## Provas

Na prova headless, 924 quadros de 22 cenários de caminhos e 1.008 quadros de 24 cenários de turbos reproduziram os hashes RGBA da v2.7. A prova de caminhos também verificou a ordem dos comandos nos 54 cortes e nos 54 retornos dos blocos. As transições de camada, fase e escala coincidiram. [Resultados dos caminhos](prova-caminhos.log) · [Resultados dos turbos](prova-turbos.log).

Cada commit final reproduziu os 16 casos com queda e as oito corridas de 60 s da v2.7. Os estados intermediários e as assinaturas finais coincidiram nos 48 casos. [Saída do conferidor](dados/fisica.log.gz).

## Como foi medido

No surge, com Chromium 157.0.8103.38 em ANGLE/Vulkan, janela X11 no Xvfb de 2.800 × 1.800 × 24 e confirmação da composição pela RTX 4090 Laptop. Processos do Chromium e da GPU nas CPUs 12–13 e 16–19 em escopo de 4 GiB. Node 26.13.1 na CPU 21. A matriz usa 1.000 bolinhas, viewport de 1.280 × 720, DPR 1 ou 2, 12 quadros de aquecimento e 42 medidos por tomada. A carga da F33 foi registrada no lock comum. Parte dos testes de caminhos coincidiu com a F32. As rodadas com a M4 foram intercaladas pelo registro de GPU.

## Conflitos locais

Os caminhos conflitam com `pr/testar-ciclo` em `externo.js`. Os turbos conflitam em `desenho.js` com `pr/camera-ladrilhos`, `pr/queda-piso` e `pr/queda-rampa`. Os dois candidatos da F33 mesclam entre si. `pr/pas-rapidas` e `pr/queda-ladrilhos` já conflitam com a base da v2.7. [Branches e SHAs conferidos](conflitos.tsv).

## Reprodução

A base é `0741412`. As tomadas da matriz usam os cinco comandos de janela da [D2](../d2/README.md), com `--alvo b9a55de` nos caminhos e `--alvo 5334890` nos turbos. O [roteiro de janela](../d2/rodar.sh) registra a carga pelo lock compartilhado. O [resumo](../d2/resumir.py) confere a ordem dos pares, os cenários e as assinaturas, e calcula as medianas e os vereditos.

A [instrumentação](instrumentacao.patch) acrescenta à D2 a escolha de base, os contadores dos caches, os tempos do aquecimento nos perfis e a prova de retorno dos blocos. Em um checkout temporário, aplique com `git apply --unidiff-zero bancada/janela/f33/instrumentacao.patch`. Em seguida use os filtros dos perfis registrados em [dados](dados/), junto com `--perfil`, `--quadros 42` e os respectivos campos `revisoes`. As tomadas da matriz usam a opção `--perfil` desligada.

As provas de pixels usam os cinco comandos headless da D2, com os novos SHAs e `--lados alvo`. O conferidor compara cada cenário com as tomadas `base` gravadas para a v2.7 na D2, incluindo os hashes RGBA, as camadas, as fases e escalas dos turbos e a assinatura da simulação. A física usa o [conferidor da bancada](../../conferir.mjs), fixado na CPU 21.

```bash
python3 bancada/janela/f33/conferir-pixels.py bancada/janela/d2/dados "$saida"/pixels-*.jsonl
bancada/janela/f33/fisica.sh "$saida/fisica" b9a55de 5334890 > "$saida/fisica.log"
```
