# F153 · `modulepreload` na abertura, só o tempo de rede

Base `d0b95eca` (v2.97) contra `v297/preload` (só o `index.html`, 12 links). Rapier fora.

## Plano, escrito antes dos números

- `servidor.mjs` serve as duas revisões direto do git, da memória, com 0, 40 ou 80 ms de atraso em **cada** resposta (HTML também), sem compactação e com `no-store`.
- Chrome for Testing sem janela, processo e perfil novos por tomada, `nice -n 15`, um por vez.
- Tempos desde o início da navegação: `botao` (a «Nova pista» da tela inicial existe), `fcp` (primeiro quadro com conteúdo, pelo navegador) e `quadro` (primeiro quadro depois de o botão existir).
- 15 rodadas por atraso. Cada rodada tem um par base × preload e um par base × base, com a ordem alternada. Ruído = mediana de |base − base|.
- **Dois protocolos.** O HTTP/1.1 (o da F96) limita o Chrome a 6 conexões por servidor, e a fila de 13 arquivos já ocupa três idas à rede, com ou sem preload. O GitHub Pages usa HTTP/2, que não tem essa fila. O HTTP/2 é a medida principal; o HTTP/1.1 fica como comparação com a F96. A regra é aplicada aos dois e os dois são entregues.
- Regra: arquivar se, com 40 ms, o ganho não passar do ruído em pelo menos 12 de 15 pares. Sem atraso, piora acima do ruído volta para a liderança.
- Controles antes: base × base sem ganho; 30 ms plantados no `arte.js` (último degrau) têm de aparecer. No preload em HTTP/1.1, o `arte.js` não é o último da fila, então ali o plantado pode sumir.

O atraso é por resposta. Banda, perda e abertura lenta do TCP não são simuladas.

## Resultado

Tempo até o botão «Nova pista», em ms (mediana de 15 pares; diferença = mediana das diferenças):

| Protocolo | Atraso | Base | Preload | Ganho | Ruído | Pares acima do ruído |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| HTTP/2 | 0 | 46,4 | 33,4 | 13,4 | 12,4 | 8/15 |
| HTTP/2 | 40 | 196,9 | 108,1 | 88,6 | 3,4 | 15/15 |
| HTTP/2 | 80 | 359,0 | 187,7 | 169,2 | 4,2 | 15/15 |
| HTTP/1.1 | 0 | 40,7 | 26,9 | 4,8 | 2,7 | 10/15 |
| HTTP/1.1 | 40 | 200,1 | 194,8 | 2,8 | 7,8 | 4/15 |
| HTTP/1.1 | 80 | 435,6 | 347,9 | 86,4 | 15,5 | 13/15 |

- **Regra a 40 ms:** passa em HTTP/2 (15/15) e não passa em HTTP/1.1 (4/15). O primeiro quadro (`fcp` e `quadro`) dá o mesmo veredito nos dois.
- **Sem atraso:** nenhuma mediana piorou.
- **Controles:** base × base a 40 ms deu +0,6 (HTTP/2) e −3,7 ms (HTTP/1.1). Os 30 ms plantados na base apareceram como 32,3 e 39,9 ms. No preload, 21,0 ms em HTTP/2 e nada em HTTP/1.1, como previsto no plano.
- **Pedidos:** todo módulo foi pedido uma vez e o Rapier nenhuma, em todas as tomadas (o roteiro para se não for assim).
- Todas as métricas e a carga: [resumo.tsv](dados-medida/resumo.tsv).
