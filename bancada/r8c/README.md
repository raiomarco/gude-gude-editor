# R8c · Editor otimizado e comparação na v2.97

**Não publicar enquanto a matriz estiver incompleta ou houver um hash exclusivo da otimizada.** O [diário de execução](RETOMADA.md) indica o último corte da coleta. A conferência final usa os resultados brutos, incluindo reprovações anteriores à retomada.

## Versões

| Papel | Revisão |
| --- | --- |
| Original do Felps | d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b |
| otimizado-2.97 | cea94e1010d961232c3e26d91ea0de82e89781f3 |
| pages-2.97 | d5ab87289fa67daeb1653a916ab767331b148810 |
| Referências de física | 39535c1 |

O porte conserva os caminhos rápidos de 5299be8 e incorpora os ajustes dos portes 4, 8, 9, 11, 13, 14, 17 e 22. A física usa a leitura compartilhada da v2.97. O porte 23 ficou de fora para preservar o desvio publicado no empurrão da batalha. A otimizada acompanha o carregamento do Rapier e a recuperação de contexto do original, invalidando também os caches gráficos que introduz.

A [primeira revisão](primeira/README.md) foi reprovada por dois pixels exclusivos. No Recomeçar, o botão Largar agora mantém o estado anterior até o novo mundo ficar pronto. O clique continua condicionado à existência da simulação. No 3D, o Worker só limpa a superfície antes do fundo no passo zero, como no porte 17. A revisão atual passou em cinco repetições de cada cena, com [370 comparações](dados/pilotos/resumo.txt). Esses pilotos ficam fora da contagem da matriz.

## Física, reinícios e batalha

| Motor | Casos | Resumos | Diagnósticos | Resumos de diagnóstico | Recomeçar | Passos com a primeira corrida |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Página | 57/57 | 6.705 | 2/2 | 120 | 1.380 | 434.700 |
| Worker | 57/57 | 6.705 | 2/2 | 120 | 1.380 | 434.700 |

A [série de física](dados/fisica.log) confere cada caso de [referência](../v297.md), incluindo os dois diagnósticos de desvio. A sonda de transporte instala o controlador de teste dentro do Worker e clona a pista uma vez para manter a identidade das peças naquela cópia. No editor, uma batalha que recebe um controlador migra para a página. As funções do controlador usam os corpos do Rapier.

Os [reinícios](dados/recomecar) cobrem 23 pistas, três cenários e 20 repetições por cenário e motor. O conferidor compara cada passo com um mundo novo do Felps usando `Object.is`. O [recuo](dados/recuos.log) voltou aos marcos 12 e 29 e confirmou a parede segmentada, com conferências nos passos 17, 31 e 52.

Os [cinco cenários de recuperação](dados/recuperacao.jsonl) incluem a falha do Worker, a restauração da tela e uma batalha sintética com 930 impulsos. Após a batalha, a nova pista voltou ao Worker. A sequência seguinte coincidiu por 300 passos com 30 bolinhas. A [troca de pistas](dados/lista.jsonl) abriu códigos de 200, 100 e 200 blocos e conferiu a saída da construção.

## Imagem

A base é a v2.97 pura na página, inclusive ao conferir o Worker da otimizada. A bancada abre três páginas no mesmo Chromium 159 em Xvfb, com escopo de 4 GiB. Ela confere o renderer e o raster, fixa o custo interno em 2 ou 9 ms e compara câmera efetiva, estado e SHA-256 do RGBA. As três páginas iniciais são duas bases e uma otimizada. Os controles extras rodam em trios da base. O relógio real pode variar sem mudar o relógio interno ou as entradas.

A matriz tem 16 combinações de RTX ou SwiftShader, DPR 1 ou 2, custo e motor da otimizada. Cada combinação pede 20 aberturas e 1.650 quadros da F73, três aberturas e 279 quadros dos seis cortes e 644 comparações R5. A R5 inclui 57 quadros de arena, o editor e 24 composições da página com as faixas a 759, 760 e 761 px. A sonda de recuo espera a primeira mensagem de previsão antes do corte para exercitar o Worker assíncrono.

[Etapas](dados/imagens/etapas.tsv) · [Frequências por índice desde zero](dados/imagens/frequencias.tsv) · [Imagens das divergências](dados/imagens/rgba) · [Controles adicionais](dados/imagens/controles)

A primeira revisão passou em 512/512 quadros de arrasto e 1.856/1.856 de checkpoints. As séries da revisão corrigida estão na fila. As [frequências de checkpoints](primeira/imagens/checkpoints.tsv) usam a numeração da fita, a partir de 1. No Circuito Espacial, RTX DPR 2 a 2 ms, o quadro 16 repetiu o hash da otimizada em 95/302 controles em cada motor. No quadro 31 foram 246/302 sem Worker e 250/302 com Worker.

## Comparação local

O [inventário](dados/pages.txt) corresponde ao original e à otimizada com os respectivos ganchos aplicados. O teste usa `git archive`, aplica cada diff em uma árvore limpa e exige igualdade byte a byte de todos os arquivos. A [demo local](dados/pages-ensaio.jsonl) coincidiu em Simples, 3D e Ao vivo nos dois modos do Worker. A origem do Pages ficou a cargo da liderança. Nenhum ganho foi estimado nesta série.

## Conferência dos arquivos compactados

Na raiz da auditoria, com Python 3 e Pillow para os PNG, execute os comandos abaixo. A opção `--final` também exige as 48 séries completas e todos os hashes da otimizada no conjunto da base. A [retomada](RETOMADA.md) descreve a reprodução com Chromium.

```bash
d=bancada/r8c
python3 -I "$d/roteiros/resumir-fisica.py" "$d/dados"
python3 -I "$d/roteiros/conferir-extras.py" "$d/dados"
python3 -I "$d/roteiros/placar.py" "$d/dados/imagens" --final
```
