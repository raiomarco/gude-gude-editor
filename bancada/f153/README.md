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
