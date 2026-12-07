# Atualização dos PRs para a v2.9 (rodada R5, 07/12/2026)

A v2.9 do Felps (`a174470`) conflita com 7 PRs abertos. Cada um foi refeito sobre a v2.9 (`v29/<nome>` no fork) e provado:
- física idêntica nos 44 casos (43 da v2.7 + pista com botão e porta);
- RGBA sem diferença na RTX e em software, DPR 1 e 2.

O push é forçado (`--force-with-lease` com o head atual) e só acontece com o «push aprovado <SHA>» do Marco.

| PR | Branch | Head atual | SHA novo |
|---|---|---|---|
| PR 7 · leituras do Rapier | `pr/leituras-rapier` | `3e90883` | `8a11e7d` |
| PR 9 · preparar a pista | `pr/preparar-pista` | `73bbd85` | `a184a0d` |
| PR 11 · montagem no editor | `pr/montagem-editor` | `a422b5f` | `054852b` |
| PR 13 · cache de desenho | `pr/desenho-cache` | `0ec5ed5` | `5bb16ba` |
| PR 14 · reuso no editor | `pr/reuso-editor` | `93faaa5` | `a92af8c` |
| PR 16 · diagnóstico do Testar | `pr/diagnostico-testar` | `7e14183` | `e3722c9` |
| PR 17 · Worker do Testar | `pr/worker-testar` | `1edac0c` | `5595e94` (substitui `b1aacce` e `9c5ccc2`) |

Os PRs 4, 5, 8 e 10 combinam limpo com a v2.9. O merge deles dá exatamente a árvore provada, então não precisam de push. Os PRs 3, 6, 12 e 15 continuam com recomendação de fechar (`FECHAMENTOS-imagem.md`).

## Comentário curto para os PRs 7, 9, 11, 13, 14 e 16 (depois do push)

```markdown
Atualizei pra v2.9. A física continua batendo nos casos de teste, agora incluindo uma pista com botão e porta, e os quadros seguem iguais aos da v2.9, com e sem placa de vídeo.
```

## Comentário do PR 17 (depois do push de `5595e94`)

```markdown
Atualizei o Worker do Testar pra v2.9. Antes, o desenho às vezes pegava o estado de um passo anterior; agora o Worker adianta até oito passos e o desenho espera o passo que o relógio pediu. Com o Worker, o 3D também limpa o canvas antes do fundo no início e, nas cenas com queda, depois da primeira espera, porque na placa de vídeo a composição dependia dos quadros anteriores. Continua opcional com `?worker=1`; sem isso o Testar fica igual ao da v2.9.

Os quadros bateram com a v2.9 em 1.200 de 1.200 comparações, na placa de vídeo e em software, com o Worker ligado e desligado, em DPR 1 e 2, e a física bateu nos 44 casos de teste (incluindo botão e porta). Num PC fraco simulado (CPU 4× mais lenta, desenho em software), a Maratona com 1.000 bolinhas teve 123,8% mais FPS com o Worker.
```
