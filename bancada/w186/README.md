# W186 — Paridade dos 24 PRs no Firefox (e bloqueio de WebKit no surge)

Base: `d0b95eca` (v2.97). Candidata: `origin/aud/integracao-32` (`d9377623`).
Máquina: `surge` (CachyOS Linux), navegadores sem janela, DPR 1.

## Versões

- **Firefox:** `159.0` (Playwright `firefox-1578`, software WebRender / canvas 2D em software).
- **WebKit:** `27.2` (Playwright `webkit-2395`, fallback `ubuntu24.04-x64`) — **bloqueado** no `surge` por bibliotecas compartilhadas ausentes no sistema (`libicudata.so.74`, `libicui18n.so.74`, `libicuuc.so.74`, `libxml2.so.2`; o host tem `libicu*.so.78` e `libxml2.so.16`). Sem instalação de pacote do sistema conforme regra.
- **Chromium (referência passo 420):** `159.0.8154.6` (Playwright `chromium-1255`, software).

## Resumo dos resultados no Firefox

- **Determinismo da base (v2.97 vs v2.97):** 100% repetível pixel a pixel (`0` pixels de diferença em todas as 207 cenas de imagem entre `V` e `V2`).
- **Prova 1 (Abertura, lista, temas, editor, salvar e reabrir):** `cima1` (36/36 cenas + salvar) e `tudo-caro` (36/36 cenas + salvar) — **72/72 iguais** em imagem e estado, salvar e reabrir idênticos à base; controles acusados (pixel 72/72, mutante de editor 2/36 em cada pista).
- **Prova 2 (Testar 2D/3D, Início/checkpoint, queda de blocos, Recomeçar, sair no meio):** `cima1` (25/25), `tudo-caro` (25/25) e `cima4-corte` (25/25) — **75/75 iguais** em imagem, estado e assinatura da física; pixel acusado 75/75; erro de física (turbo +1%) acusado em `cima1` (10/25 + passo 420) e `tudo-caro` (11/25 + passo 420; `cima4-corte` não atravessa seus 4 turbos até o passo 540).
  - **Passo 420 (mesma semente e passo de largada, v2.97 = candidata):** `cima1` `35bf5044`, `tudo-caro` `54bf42e1`, `cima4-corte` `812011a5` — **idêntico ao Chromium `159.0.8154.6` nas 3 pistas**.
- **Prova 3 (`requestIdleCallback` e grade incompleta):** no Firefox, `typeof window.requestIdleCallback === "function"`. Com `requestIdleCallback` nativo e com `requestIdleCallback` removido (simulando ausência no Gecko), a corrida anda com grade incompleta, a grade enche até completar com assinatura idêntica à `v2.97`, e sair no meio não deixa timer/callback nem simulação viva (5/5 OK + controles `K` e `KS` acusados).
- **Prova 4 (Worker `?worker=1`):** corridas em `cima1` (20/20), `tudo-caro` (20/20) e `cima4-corte` (20/20) — **60/60 iguais** em imagem, estado e assinatura da física (passo 420 igual), pixel acusado 60/60, erro de física no Worker acusado em `cima1` (6/20 + passo 420) e `tudo-caro` (6/20 img, 7/20 est + passo 420). Falhas na abertura (2/2) e no meio no passo 60 (2/2) voltam para a página com grade nova e assinatura idêntica à `v2.97`.
- **Prova 5 (`modulepreload`):** 12 links `<link rel="modulepreload">` em 3 modos de cache (`public, max-age=60`, sem `Cache-Control`, `no-store`) — 15 pedidos totais (igual à v2.97), 0 pedidos duplicados, 0 erros/avisos, `rapier2d-compat-0.14.0.es.js` fora da abertura.
- **Prova 6 (`contextlost` e `contextrestored`):** simulado em software (`isContextLost() = true` + `contextlost` + limpeza do backing store + `contextrestored`) no Editor e no Testar (2D e 3D) em `cima1` e `tudo-caro` — recuperação sem erros e **0 pixels de diferença** entre `v2.97` e candidata após restauração. Em `tudo-caro` 3D, os canhões diferem em 1058 px (0,10%) entre a tela restaurada e uma tela sem perda, de forma idêntica na `v2.97` e na candidata (comportamento já da `v2.97`).

## O que não foi provado

- Execução no **WebKit real** (bloqueado no `surge` por `libicudata.so.74`, `libicui18n.so.74`, `libicuuc.so.74` e `libxml2.so.2`).
- Perda real de contexto por queda de GPU em hardware (Canvas 2D headless em software não dispõe de gatilho nativo para perda real de GPU; provada apenas via eventos + `isContextLost()` + limpeza do backing store).

## Como repetir

```bash
export PLAYWRIGHT_BROWSERS_PATH=/tmp/gude-w186-navegadores
RUN="systemd-run --user --slice=app-carga.slice --scope -q nice -n 15"
$RUN node bancada/w186/prova1-editor.mjs /tmp/gude-w186-res/p1-ff-cima1.json --motor firefox --pista cima1 --mutante
$RUN node bancada/w186/prova2-testar.mjs /tmp/gude-w186-res/p2-ff-cima1.json --motor firefox --pista cima1 --mutante
$RUN node bancada/w186/prova3-grade.mjs /tmp/gude-w186-res/p3-ff.json --motor firefox
$RUN node bancada/w186/prova4-worker.mjs corrida /tmp/gude-w186-res/p4-ff-cima1.json --motor firefox --pista cima1 --mutante
$RUN node bancada/w186/prova4-worker.mjs falhas /tmp/gude-w186-res/p4-ff-falhas.json --motor firefox
$RUN node bancada/w186/prova5-preload.mjs /tmp/gude-w186-res/p5-ff.json --motor firefox
$RUN node bancada/w186/prova6-contexto.mjs /tmp/gude-w186-res/p6-ff-cima1.json --motor firefox --pista cima1
```
