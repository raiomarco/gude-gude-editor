# S192 — Uso longo, memória e pressão no Chrome (BASE `d0b95eca` vs CANDIDATA `d9377623`)

Comparação da v2.97 (`d0b95eca`) com `origin/aud/integracao-32` (`d9377623`, 24 PRs) em Chrome headless no `arc` (Windows, prioridade `BelowNormal`).

## Roteiros

- `comum.mjs`: servidor local (sem rede externa, registra 404), sonda somente-leitura, relógio controlado, rastreador de canvases vivos (`WeakRef`) e ouvintes, guarda de jogo aberto e controles acusados (`K1_guardado_obsoleto`, `K2_vazar_canvas`).
- `png.mjs`: comparação pixel-a-pixel de capturas PNG.
- `prova1-sessoes.mjs`: sessões sorteadas com semente e relógio controlado (mín. 20 sessões × 600 ações em `cima1`, `tudo-caro`, `canhoes-198`, `longa` e `vazia`); compara rascunho, análise, avisos, histórico e código a cada 50 ações, e imagem a cada 200 ações.
- `prova2-memoria.mjs`: 60 ciclos com relógio real de editar, testar 2D/3D, sair e trocar de pista; coleta heap JS pós-GC, canvases vivos (qtd e MB), ouvintes e nós do DOM a cada 5 ciclos.
- `prova3-pressao.mjs`: 1.000 bolinhas em 3D (20 entradas/saídas) e perda/restauração do contexto do canvas (`contextlost`/`contextrestored`) no editor e no meio da corrida 3D.
- `bissectar.mjs`: minimizador de sequência (delta debugging) e isolamento de PR tirando um de cada vez.
- `resumo.mjs`: consolida `dados/*.json` em `dados/resumo.json` e imprime as tabelas.

## Como reproduzir (PowerShell 7, no `arc`)

```powershell
node bancada/s192/prova1-sessoes.mjs --controle
node bancada/s192/prova1-sessoes.mjs --sessoes 20 --acoes 600
node bancada/s192/prova2-memoria.mjs --controle
node bancada/s192/prova2-memoria.mjs --ciclos 60 --passo 5
node bancada/s192/prova3-pressao.mjs --entradas 20 --pista tudo-caro
node bancada/s192/resumo.mjs
```

## Resultados

*(em andamento — preenchido ao final da bateria)*
