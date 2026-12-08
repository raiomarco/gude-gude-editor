# A v2.9 otimizada passou nas provas de física e imagem

A integração foi feita no surge em 07/12/2026 sobre `a174470`. O aplicativo passou nos 44 casos de física e nos 8.760 quadros da bancada. A página lado a lado passou em 2.968 quadros. As duas branches estão prontas para publicação pela liderança.

| Entrega | Branch | Base |
| --- | --- | --- |
| Editor otimizado | `otimizado-2.9` (`0fb1ad8`) | `a174470` |
| Comparador | `pages-2.9` (`93d2b32`) | `1a14923` |
| Evidências | `aud/otimizado-2.9` | `240b787` |

## O que entrou

- PRs da R5 de codificação, portais, leituras do Rapier, grade fina, preparo da pista, ímã, montagem, cache de desenho, reuso no editor, diagnóstico e Worker. As conexões visíveis e o índice de seleção também entraram. [Resultado da R5](../rodada-v2.9/README.md)
- Arrasto com pontas, formas e caixas reaproveitadas, preservando a propagação do S da transição de largura. A preparação antecipada usa a análise completa do editor.
- Worker com retrato de botão e porta, interpolação, recuo antes do corte e clarão dos choques atualizado. A porta continua como corpo cinemático no Rapier.
- Desenho com camadas incrementais, recorte dos turbos, traço das paredes em faixa em software no DPR 1 e borrado da queda em software. O atlas parcial entra na montagem do 3D em software. Canhões e cortes seguem a composição validada para a RTX.
- Os caches respeitam a mudança de arte. O topo do pino fica na superfície HTML da v2.9, inclusive para PNG e para pino sem aro. O caminho de topos por ImageBitmap da v2.7 ficou de fora.
- O rascunho de Funis JS ficou de fora pelo custo medido na R5. As setas experimentais da R5 e o spike F76 também ficaram fora do porte de `3d3cd1d`.

## Provas

- **Física 44/44.** Node 26.13.1, CPU 28. O caso de botão e porta terminou com a assinatura `febbbcf1`, igual à referência da v2.9. [Saída dos 44 casos](fisica.txt)
- **3D 3.300/3.300 por perfil.** A matriz tem 40 cenários com Maratona e Tudo Caro, com e sem queda, câmera parada e seguindo, em 320 × 239, 585 × 464, 911 × 697, 1280 × 720 e 1920 × 1080. Nessa fita há quatro cortes e pelo menos um bloco ocupado que cai. [Matriz RTX](f73-app-rtx.jsonl.gz) · [Matriz em software](f73-app-b.jsonl.gz)
- **Fitas adicionais RTX 540/540 por DPR.** Botão e porta, PNG, editor, carregamento e Worker ligado e desligado. [DPR 1](r5-app-rtx-1.jsonl.gz) · [DPR 2](r5-app-rtx-2.jsonl.gz)
- **Fitas adicionais em software 540/540 por DPR.** A revisão `d88dcea` mudou 27 quadros de Cima1 em Simples, no DPR 2, tanto com quanto sem Worker. `0fb1ad8` manteve o traço completo fora do DPR 1. A rechecagem fez 138/138, incluindo as duas fitas que divergiam. A abertura em software DPR 2 também passou nos dez cenários em duas tomadas de cada lado. [DPR 1](r5-app-b-1.jsonl.gz) · [DPR 2 antes da correção](r5-app-b-2.jsonl.gz) · [Rechecagem](r5-paredes-b-2.jsonl.gz) · [Aberturas](abertura-paredes-b.jsonl.gz)
- **Controle.** Cada comparação usa o mesmo perfil, DPR, câmera, passos, relógio e agenda de corte. No primeiro quadro instável, a variante precisa ter aparecido entre cinco tomadas do original. Nos quadros seguintes, o hash do RGBA inteiro, as poses e o estado têm de bater.
- **Arte.** A árvore de `a174470` não inclui imagens de arte. A prova usa o fallback procedural e decodifica um PNG sintético com transparência para exercitar a troca e o retorno à arte padrão.

## Página

A raiz mantém o comparador. `/original/` usa `a174470` com o gancho da demo em `externo.js`. `/otimizado/` usa a árvore otimizada com os ganchos da demo no Testar e nos dois módulos do Worker. Os demais arquivos dos dois lados batem byte a byte com suas respectivas árvores.

| Prova | RTX DPR 1 | RTX DPR 2 | Software DPR 1 | Software DPR 2 |
| --- | ---: | ---: | ---: | ---: |
| Testar nos iframes, câmera parada com zoom e arrasto | 128/128 | 128/128 | 128/128 | 128/128 |
| Testar nos iframes, câmera seguindo | 128/128 | 128/128 | 128/128 | 128/128 |
| Fitas de editor e carregamento | 186/186 | 186/186 | 186/186 | 186/186 |
| Abertura e corrida 3D nos dois endpoints | 300/300 | 300/300 | 300/300 | 300/300 |

Os iframes cobriram Simples e 3D, com e sem Worker e com e sem queda. As aberturas e a corrida 3D usaram 585 × 464 e 1280 × 720 CSS, com cinco tomadas do original para cada primeiro quadro. Os ensaios separados da página em RTX deram assinaturas iguais no passo 420 em Simples e 3D. No modo ao vivo, coincidiram no passo 60.

[Iframes em RTX](iframes-rtx.jsonl.gz) · [Iframes em software](iframes-b.jsonl.gz) · [Aberturas em RTX](f73-pagina-rtx.jsonl.gz) · [Aberturas em software](f73-pagina-b.jsonl.gz) · [Fluxo real da demo](pages-smoke.jsonl.gz)

[Editor RTX DPR 1](r5-pagina-rtx-1.jsonl.gz) · [Editor RTX DPR 2](r5-pagina-rtx-2.jsonl.gz) · [Editor software DPR 1](r5-pagina-b-1.jsonl.gz) · [Editor software DPR 2](r5-pagina-b-2.jsonl.gz)

## Medição curta

Cada cenário teve três pares no mesmo perfil, comparando `0fb1ad8` à média de duas tomadas de `a174470` por par. A tabela mostra as medianas dos valores de cada lado e das variações calculadas por par. A última coluna conta os pares em que o ganho excedeu a variação entre os dois controles (A/A). Para FPS e ritmo, maior é melhor. Para tempos, menor é melhor.

O 3D rodou com DPR 1, janela de 1280 × 720, câmera seguindo e 1.000 bolinhas já espalhadas. A janela nominal foi de 2,5 s e foi estendida quando necessário para incluir pelo menos dois cortes nas pistas com queda. A primeira rodada da otimizada usou o Worker. O perfil B usa rasterização por software e CPU desacelerada 4×. Ritmo mede o avanço físico em relação a 60 passos por segundo de tempo real.

No editor, o arrasto reproduz a fita F60 e mede o tempo por quadro. O preparo usa a pista sintética da F60 com 200 bolinhas e mede do clique em Testar até o botão Largar ficar habilitado, após 1,1 s de espera no editor. A primeira tentativa usou a Maratona, que excede o limite do campo do editor, e foi descartada.

| Perfil | Cenário e métrica | Original → otimizada | Ganho | A/A | Pares acima do A/A |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona sem queda, FPS | 4,68 → 10,91 | +132,4% | 5,9% | 3/3 |
| B | Maratona sem queda, intervalo p95 | 269,20 → 161,40 ms | +49,3% | 16,7% | 3/3 |
| B | Maratona com cortes, FPS | 4,01 → 4,07 | +1,5% | 9,6% | 1/3 |
| B | Maratona com cortes, ritmo | 6,69% → 24,24% | +274,9% | 7,9% | 3/3 |
| B | Tudo Caro com cortes, FPS | 3,22 → 3,49 | +9,5% | 15,1% | 0/3 |
| B | Tudo Caro com cortes, ritmo | 5,29% → 20,63% | +282,9% | 15,1% | 3/3 |
| B | Arrasto, mediana por quadro | 194,57 → 117,10 ms | +39,7% | 4,1% | 3/3 |
| B | Testar até Largar após o preparo ocioso | 872,60 → 193,00 ms | +78,1% | 8,2% | 3/3 |
| RTX | Maratona sem queda com Worker, FPS | 58,88 → 59,96 | +1,8% | 2,2% | 2/3 |
| RTX | Maratona sem queda com Worker, intervalo p95 | 27,60 → 21,70 ms | +21,4% | 0,3% | 2/3 |
| RTX | Maratona com cortes e Worker, FPS | 59,06 → 39,60 | −33,1% | 0,8% | 0/3 |
| RTX | Tudo Caro com cortes e Worker, FPS | 53,10 → 29,60 | −43,4% | 19,5% | 0/3 |
| RTX | Maratona com cortes, modo padrão, FPS | 58,64 → 58,66 | −0,7% | 1,5% | 0/3 |
| RTX | Tudo Caro com cortes, modo padrão, FPS | 50,97 → 52,66 | −8,5% | 28,0% | 0/3 |
| RTX | Arrasto, mediana por quadro | 34,93 → 19,40 ms | +43,5% | 3,8% | 3/3 |
| RTX | Testar até Largar após o preparo ocioso | 135,65 → 32,60 ms | +75,1% | 3,6% | 3/3 |

As pistas com cortes avançaram mais passos de física no perfil B, com FPS dentro da variação dos controles. A Maratona com cortes teve p95 mais alto nessa amostra curta, de 392,00 para 1.069,20 ms. O maior intervalo por tomada caiu de 2.103,75 para 1.069,20 ms, com ganho acima do A/A em dois pares. O número de quadros por tomada muda bastante nesse cenário, o que torna o p95 sensível à inclusão da pausa do corte.

Na RTX, os cortes com Worker tiveram pausas mais longas. Quando um corte chega depois de o Worker simular o passo exibido, o código reconstrói a simulação e repete os passos até o corte. No modo padrão, com o Worker desligado, a variação mediana de FPS ficou dentro do A/A nas duas pistas.

[3D perfil B](medida-b.jsonl.gz) · [Arrasto perfil B](medida-editor-b.jsonl.gz) · [Preparo perfil B](medida-preparo-b.jsonl.gz) · [3D RTX com Worker](medida-rtx.jsonl.gz) · [Cortes RTX no modo padrão](medida-rtx-principal.jsonl.gz) · [Editor RTX](medida-editor-rtx.jsonl.gz)

## Reprodução

No surge, a partir de um checkout do fork com os SHAs locais, [prepare os roteiros](roteiros/preparar.sh). Cada unidade reserva a fila do GUDE pelo PID, verifica o load1 e encerra o Chromium antes de devolver a vaga.

```bash
pasta_r5b=$(mktemp -d /tmp/gude-r5b-repetir.XXXXXXXX)
bash bancada/otimizado-2.9/roteiros/preparar.sh "$pasta_r5b"
mkdir -p "$pasta_r5b/app"
git archive otimizado-2.9 | tar -x -C "$pasta_r5b/app"

rodar_r5b() {
  local nome=$1
  shift
  systemd-run --user --wait --collect --unit="gude-r5b-repetir-$nome-$$" \
    --working-directory="$PWD" \
    --property="StandardOutput=append:$pasta_r5b/$nome.log" \
    /usr/bin/bash "$pasta_r5b/unidade.sh" "$@"
}

rodar_r5b fisica fisica "$pasta_r5b/app"
rodar_r5b app-rtx bateria "$pasta_r5b/bateria.sh" prova d88dcea rtx
rodar_r5b app-software bateria "$pasta_r5b/bateria.sh" prova d88dcea b
rodar_r5b paredes bateria "$pasta_r5b/bateria.sh" paredes 0fb1ad8
rodar_r5b pagina bateria "$pasta_r5b/bateria.sh" iframes 93d2b32 0fb1ad8
rodar_r5b medida bateria "$pasta_r5b/bateria.sh" medida 0fb1ad8
rodar_r5b medida-rtx-principal bateria "$pasta_r5b/bateria.sh" medida-rtx-principal 0fb1ad8
python3 "$pasta_r5b/resumo.py" "$pasta_r5b"
```

Para retomar a matriz em software, use a etapa `retomada` após guardar `f73-app-b.jsonl`. Ela pula os cenários já gravados e prova os restantes em dois contextos no mesmo Chromium. A medição usa uma tomada por vez.
