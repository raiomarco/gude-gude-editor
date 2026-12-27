# Z207 — Diagnóstico de seis defeitos do editor na v3.0 pura

Verificação em Chrome headless (`159.0.8154.58`, software canvas) com gestos reais via CDP (`Input.dispatchTouchEvent` para A–D; `Input.dispatchMouseEvent` e `Input.dispatchKeyEvent` para E–F) e controles positivos.

- **Base testada (v3.0 pura do Felps):** `4c7ba5b6d39065fd809c0df58795f2675fa250b7`
- **PR testado para o caso F (`origin/pr/limite-par`):** `5760c51859cbb76acef86fb9716982b37c2585e0`
- **Protótipo com os consertos (`v300/defeitos-editor`):** `f1b6d4a2688f52353f171655c6624332b6c8f8f1` (5 commits sobre `4c7ba5b6`, sem PR aberto)

## Resumo dos seis casos

| Caso | Existe na v3.0? | Causa raiz (v3.0 pura) | Conserto (`v300/defeitos-editor`) | Prova e controle |
| --- | --- | --- | --- | --- |
| **A** (`pointercancel` no arrasto) | **Sim** | `editor.js:2230` (listener `pointercancel` em `tela` descarta `arraste` sem reverter `origens` nem chamar `reanalisar()`) | `ecee7c39` (`editor.js` +11/−2): extrai `cancelarArraste()` e reverte peça/alça/retângulo | v3.0: peça fica em `{1540, 647}`, `historico: 0`, Desfazer diz «Nada para desfazer.»; controle `touchEnd` grava `historico: 1` e Desfazer volta a `{1368.32, 790}`. Fix: volta no próprio `pointercancel`; controle inalterado. |
| **B** (teclado em celular deitado corta `#nomes-ok`) | **Sim** | `index.html:829-831` (`.centro-ext` / `.janela-ext` sem `max-height` nem `overflow-y`) | `89e30478` (`index.html` +1/−1): `max-height: calc(100% - 16px); overflow-y: auto` em `.janela-ext` | v3.0: em `844x210` e `740x195`, `#nomes-ok` fica fora da viewport (`top: 219..251` / `211..243`) sem rolagem (`scrollTop: 0`, `gerou: false`); controle em pé (`390x460`) passa (`gerou: true`). Fix: janela rola com dedo (`scrollTop: 136`/`143`), `#nomes-ok` entra na tela e gera o código (`gerou: true`). |
| **C** (aba escondida no arrasto deixa gesto aberto) | **Sim** | `editor.js:3015` (`blur` só limpa `teclasDaCamera`; não há listener de `visibilitychange`) | `8147b207` (`editor.js` +12/−1): `soltarGestoPendente()` em `blur` e `visibilitychange` (`document.hidden`) | v3.0: tanto `visibilitychange` sozinho quanto com `blur` mantêm `arraste` aberto, `dedos: 1`, `emGesto: true`; 1 dedo novo dispara pinça fantasma (`dedos: 2, pinca: true`). Controle (`touchEnd`) limpa tudo. Fix: zera `arraste`/`dedos`/`emGesto` e reverte a peça nos dois cenários; controle inalterado. |
| **D** (tela baixa: painel da peça cobre botões de toque) | **Sim** | `editor.js:1435` (`areaLivre()` força `Math.max(y1 + 80, y2)`), `editor.js:2833,2838-2839` (`#ed-opcoes-lado` `z-index: 6` vs `#ed-ferramentas` `z-index: 2`), `editor.js:2893-2894` (`posicionarOpcoesAoLado()` abre `.abaixo` sobre `#ed-ferramentas`) | `3ae626ab` (`editor.js` +12/−2): respeita topo real de `#ed-ferramentas` e abre o slider ao lado (`.lado-dir`/`.lado-esq`) quando não cabe acima nem abaixo | v3.0: em `740x360` com slider aberto, cobre os 4 botões (`ed-checkpoint`, `ed-desfazer-toque`, `ed-refazer-toque`, `ed-grupo-toque`); em `667x320` fechado, cobre `ed-refazer-toque` (`390 px²`). Controle `390x844` livre. Fix: 0 botões cobertos em todos os cenários; slider funciona (`sliderMudou: true`). |
| **E** (`Escape` no meio do arrasto) | **Sim** | `editor.js:3001` (`keydown` de `escape` faz `marcados.clear(); mostrarPainel()` sem verificar `arraste`) | **Não consertado** (dúvida de escolha de design) | v3.0: `Escape` zera `marcados` (`[2] -> []`), mas `arraste` segue ativo, a peça continua andando com o mouse (`{1004, 70} -> {1164, 10}`) e é solta desmarcada (`historico: 4`). Controles (arrasto sem Escape; Escape fora de arrasto) funcionam. **Dúvida:** `Escape` deve cancelar o arrasto e devolver a peça à origem, ou ser ignorado enquanto arrasta (seguindo o padrão de `Ctrl+X`/`Delete`/`desfazer` em `editor.js:630-645, 2996, 3000`)? |
| **F** (colar Porta com 199 blocos perde a seleção) | **Sim** (e **ainda existe** em `origin/pr/limite-par` `5760c518`) | `editor.js:1376-1390` (`colar()` só conta `comPar` para `Azul` e `Botão`, nunca `Porta`/`Rosa`, e sempre sobrescreve `marcados` mesmo com `novos.length === 0`) | `f1b6d4a2` (`editor.js` +21/−6): agrupa pares e reserva vaga nos dois sentidos (`paresPendentes`), e só troca `marcados` se `novos.length > 0` | v3.0 e `5760c518`: colar `Porta` em 199 (e também `Botão` em 199, `Portal Rosa` em 199, `Reta` em 200) zera `marcados` (`[]`); controle `Porta` em 198 cola o par (`200`, `marcados: [199, 200]`). Fix: preserva a seleção original em todos os casos cheios, cola só a `Reta` sem criar `Porta` órfã em `reta+porta` com 198 blocos, e mantém o controle de 198 igual. |

## Imagens

- **B (celular deitado `844x210` com teclado simulado):**
  - Antes (v3.0 pura): `imagens/b-v300.png`
  - Depois (fix `89e30478`, rolado até `#nomes-ok`): `imagens/b-rolado-fix.png` (e antes de rolar: `imagens/b-fix.png`)
- **D (tela baixa com toque):**
  - `740x360` com slider aberto — antes: `imagens/d-slider-v300.png`, depois: `imagens/d-slider-fix.png`
  - `667x320` com slider fechado — antes: `imagens/d-fechado-v300.png`, depois: `imagens/d-fechado-fix.png`

## Como repetir

```bash
node bancada/z207/auditar.mjs 4c7ba5b6d39065fd809c0df58795f2675fa250b7 /tmp/gude-z207-v300.json /tmp/gude-z207-imgs v300
node bancada/z207/auditar.mjs 5760c51859cbb76acef86fb9716982b37c2585e0 /tmp/gude-z207-limite-par.json /tmp/gude-z207-imgs lim F
node bancada/z207/auditar.mjs v300/defeitos-editor /tmp/gude-z207-fix.json /tmp/gude-z207-imgs fix
node bancada/z207/resumir.mjs /tmp/gude-z207-v300.json /tmp/gude-z207-limite-par.json /tmp/gude-z207-fix.json
```

## O que não foi provado

- Celular físico real (Android/iOS, Chrome mobile / Safari iOS), digitador de toque em hardware e gestos reais do sistema operacional que disparam `pointercancel` (notificação, gesto de voltar pela borda).
- Teclado virtual real do sistema operacional (`visualViewport` encolhendo sem redimensionar `layout viewport`, comportamento de foco/scroll automático do iOS Safari e Android Chrome).
- Disparo nativo de `visibilitychange` ao trocar de aba ou minimizar o app em navegador com janela (em Chromium headless, `bringToFront()` de outra aba não emite `visibilitychange` nem `blur`; o teste C exercitou o evento `visibilitychange` + `Page.setWebLifecycleState("frozen"/"active")`).
- Aceleração de GPU / composição nativa (o teste rodou em software canvas headless).
