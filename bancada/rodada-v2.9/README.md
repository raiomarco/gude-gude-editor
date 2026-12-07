# Rodada R5 do GUDE GUDE — v2.9

Base `a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9`, lançada em 07/12/2026 às 18h38 em Brasília. As quinze branches `v29/*` partem desse commit. A `main` local avançou de `0741412` para `a174470` a partir dos objetos que já estavam no surge.

## Resultado por PR

<!-- resultado:inicio -->
| PR ou rascunho | Conflito | SHA rebaseado | Física | Imagem | Ganho | Recomendação |
| --- | --- | --- | --- | --- | --- | --- |
| 4 · codificar | Limpo | `6e05594` | 44/44¹ | 0/32 RGBA | Pendente | Segurar até medir |
| 5 · portais | Limpo | `e8d8357` | 44/44 | 0/56 RGBA | Pendente | Segurar até medir |
| 7 · leituras Rapier | Sim | `8a11e7d` | 44/44 | 0/24 RGBA | Pendente | Segurar até medir |
| 8 · grade fina | Limpo | `63ac6c3` | 44/44 | 0/24 RGBA | Pendente | Segurar até medir |
| 9 · preparar pista | Sim | `a184a0d` | 44/44 | 0/24 RGBA | Pendente | Segurar até medir |
| 10 · ímã no editor | Limpo | `d5e7015` | 44/44¹ | 0/160 RGBA | Pendente | Segurar até medir |
| 11 · montagem do editor | Sim | `054852b` | 44/44 | 0/192 RGBA | Pendente | Segurar até medir |
| 13 · cache de desenho | Sim | `5bb16ba` | 44/44¹ | 0/200 RGBA | Pendente | Segurar até medir |
| 14 · reuso no editor | Sim | `a92af8c` | 44/44 | 0/264 RGBA | Pendente | Segurar até medir |
| 16 · diagnóstico do Testar | Sim | `e3722c9` | 44/44¹ | 0/600 RGBA | Pendente | Segurar até medir |
| 17 · Worker do Testar | Sim | `5595e94` | 44/44¹ | 0/1200 RGBA | Pendente | Segurar até medir |
| Conexões visíveis | Limpo | `ee1fdcd` | 44/44¹ | 0/436 RGBA | Pendente | Segurar até medir |
| Índice de seleção | Limpo | `ea66c25` | 44/44¹ | 0/92 RGBA | Pendente | Segurar até medir |
| Funis JS | Limpo | `581eafd` | 44/44 | 0/56 RGBA | Pendente | Segurar até medir |
| Setas do editor | Sim | `ad78690` | 44/44 | 0/608 RGBA | Pendente | Segurar até medir |
<!-- resultado:fim -->

¹ Porta conferida diretamente. Os 43 casos restantes usam a prova da base quando os quatro módulos carregados pelo conferidor têm os mesmos bytes no SHA da branch. Para o PR 14, a prova Node vale nos dois SHAs do porte porque o ajuste depois do primeiro commit só alterou as camadas do editor e do Testar.

A recomendação anterior de fechar os PRs 3, 6, 12 e 15 fica registrada. Esses quatro ficaram fora do rebase da R5.

## Referências físicas

A base repetiu os 44 casos em duas rodadas independentes no surge com Node 26.13.1. [Saídas dos dois controles](controles-fisica.txt)

| Referência | Casos | Recorte |
| --- | ---: | --- |
| [Oficiais](../referencia-a174470.json) | 8 | Cima1 a Cima4, 200 e 1.000 bolinhas, 60 s |
| [Extra](../referencia-a174470-extra.json) | 9 | Portal, bumper, caixa, canhões, funil, peças da v2.5, corridas longas e checkpoint no final |
| [Estresse](../referencia-a174470-estresse.json) | 10 | Tudo Caro, Longa, Diagonal, Roletas e Funis, 200 e 1.000 bolinhas, 60 s |
| [Queda](../referencia-a174470-queda.json) | 16 | Mesma agenda da v2.7, com grades, isolamento entre mundos e estado lido pelo desenho |
| [Botão e porta](../referencia-a174470-botao-e-porta.json) | 1 | 30 bolinhas, 20 s e resumo a cada passo. Uma abertura, um corte que desativa a porta e 30 chegadas. Assinatura `febbbcf1`. |

O conferidor v2.9 inclui o acionamento e a queda do botão, o início e o fim do deslizamento, a pose cinemática, a velocidade e a habilitação do corpo Rapier da porta. O caso dedicado reprova se o botão deixar de acionar a porta, se ela deixar de abrir por inteiro ou se continuar habilitada após o corte.

A prova de dados do editor comparou 25 pistas, entre elas botão e porta e uma transição de largura seguida do Salão de pinos. Também conferiu código legado fora do campo, bytes do código, resultado da leitura e três opções de montagem.

## Cobertura de imagem

Foram 3.968 quadros comparados, 992 em cada combinação de RTX ou software com DPR 1 ou 2. Nenhum quadro divergiu em RGBA. As cinco repetições da abertura e do primeiro quadro da Maratona na RTX produziram um único hash em cada DPR. [Evidências das provas](resultados.json.gz)

- **F44.** Hash SHA-256 dos bytes RGBA copiados em escala 1:1 para uma superfície de leitura em CPU. O navegador usa a RTX ou o raster em software, em DPR 1 e 2. A prova registra o renderer, o estado do Canvas e do raster e o limite de 4 GiB.
- **Física isolada.** As cinco branches só de física passam pela fita curta da porta. Portais e Funis JS também entram em uma fita curta que captura a travessia pelo portal ou pelo cano.
- **F60.** Gestos de arrasto, zoom e seleção e fluxos de geração e abertura de código no editor. São usados 2 e 9 ms para forçar os dois caminhos do custo de encontros durante o arrasto. O caso do par novo seleciona o botão e segue seu número até a porta.
- **F52.** O Testar usa a fita dos passos e da câmera de Cima1 e Maratona, com abertura, corte, câmera lenta, pausa, Recomeçar e Voltar. No teste do Worker há tomadas ligado e desligado. A pista nova confere a porta fechada, acionada, abrindo, aberta, caída e restaurada após Recomeçar. A posição no mundo Rapier e o estado usado para interpolação são comparados nos mesmos quadros.
- **Arte e miniaturas.** A prova do PR 13 troca imagens do chão, piso e parede e volta ao desenho tradicional, alternando zoom. Exercita miniaturas frias e quentes com três temas.
- **Quadro instável.** A bancada coleta cinco tomadas da base na RTX. No primeiro quadro da Maratona, aceita hashes que apareceram em qualquer uma delas. Todos os estados e os quadros seguintes precisam coincidir.

## Ganhos na v2.9

Cada recorte tem três pares e controle A/A. A tabela marca ganho quando a mediana supera a variação mediana do controle e pelo menos dois pares passam do seu A/A. Para reuso e diagnóstico, a métrica é o número de montagens ou de mundos criados no mesmo fluxo. Os ensaios são separados e seus ganhos não se somam.

- **Física.** `ab.mjs` mede o tempo por passo nas pistas de portal, Maratona e Funis. A grade fina usa a primeira criação da Maratona. O preparo de pista usa a segunda criação sobre a mesma montagem.
- **Editor.** Codificação e montagem usam 200 peças. Ímã, conexões, seleção e setas usam o tempo medido na fita do gesto. Reuso e diagnóstico usam os fluxos do Testar.
- **Desenho e Worker.** O cache mede preparo do 3D, quadro com zoom e miniatura repetida da Maratona. A sonda do Worker mede quadros e avanço da física com raster em software, 1.000 bolinhas e renderizador desacelerado 4×.

## Reprodução

O conferidor recebe a pasta extraída de cada árvore. A origem de todas as referências é `a174470`. Para o caso do botão e da porta:

```sh
taskset -c 18 node bancada/conferir.mjs comparar /caminho/checkout \
  bancada/referencia-a174470-botao-e-porta.json
```

[Prova de pixels](pixels.mjs), [fitas](pagina.mjs) e [medições em Node](medir-node.mjs). O lançador do Chromium usa janela X11, Xvfb, CPUs 4–11 e um escopo systemd de 4 GiB. `pixels.mjs` recebe `rtx` ou `software`, o DPR e, opcionalmente, uma expressão regular para o caso ou branch. A prova do editor reaproveita a fita de `2e87137`. O fluxo do Testar reaproveita a fita de `57958d7`.

[Acompanhamento do upstream](../upstream/acompanhamento.md) · [Catálogo atualizado](../auditoria/CATALOGO.md)
