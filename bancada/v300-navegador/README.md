# V300-D: prova dos 24 PRs juntos no Chrome contra a v3.0 pura

- **Base (v3.0 pura):** `4c7ba5b6d39065fd809c0df58795f2675fa250b7`
- **Candidata (`origin/aud/v300-integracao`):** `70f84389d8508cc4ca39d7103f6864f7bf145e52` (os 24 PRs integrados)
- **Ambiente:** surge (Linux), Chromium `159.0.8154.58` headless, canvas 2D por software (`disabled_software`), 26/12/2026 (horário de Brasília).

## Resumo dos resultados

| Bloco | Escopo | Resultado |
|---|---|---|
| 1. Imagem (editor) | `cima4`, `tudo-caro`, `freio-e-barreira`, `freio-barreira-queda` (zoom, 3 temas, miniaturas 2×, 2 arrastos seguidos, seta segurada, Sentido da Pista, recusa do Testar na `cima4`) | **97/97** RGBA + estado iguais (0 ruído) |
| 1. Imagem (Testar sem Worker) | `cima4-corte`, `tudo-caro`, `freio-e-barreira` (DPR 1 e DPR 2), `freio-barreira-queda` (2D/3D, largada, freio/pegadas no piche, barreira batendo e caindo, queda de blocos, zoom entrando/saindo, troca de tema, recomeçar, checkpoint) | **205/205** RGBA + estado + assinatura física iguais (0 ruído) |
| 1. Imagem (Testar com `?worker=1`) | `cima4-corte`, `tudo-caro`, `freio-e-barreira`, `freio-barreira-queda` (2D/3D, largada, freio/pegadas no piche, barreira batendo, zoom, troca de tema, recomeçar, checkpoint, assinatura do Worker) | **148/148** RGBA + estado + assinatura física iguais (0 ruído) |
| 1. Queda + grade adiada (`N`) | `freio-barreira-queda` (quedas nos passos 360 e 500: freio, caixa, barreira) e `tudo-caro` sem `requestIdleCallback` (confirmação sob demanda até `derrubarBlocos`) | **12/12** RGBA + estado iguais (0 ruído) |
| 2. Uso (gesto real mouse/teclado) | Puxar freio, barreira, botão+porta e portal da biblioteca; arrastar 2× seguidas pista com freio+barreira; Ctrl+Z durante arrasto; copiar o par (porta→botão, portal rosa→azul, freio+barreira); seta segurada; Ctrl+Z/Ctrl+Y; trocar tema; Testar 1x→2x→4x→8x→1x→8x; «Gerar código» bloqueado sem testar/checkpoint/50 bolinhas e liberado só após teste completo com 300 bolinhas (rebloqueia ao mexer, relibera com Ctrl+Z) — sem e com `?worker=1` | **38/38** RGBA + estado + histórico + seleção + código gerado byte-a-byte iguais |
| 3. Abertura (`modulepreload`) | 12 módulos do `modulepreload` na raiz e em `/gude-gude-editor/`, sem e com `?worker=1` | **5/5 OK** (12/12 HTTP 200, 0 404, 0 `pageerror`, 0 avisos/erros no console) |
| **Total RGBA + estado** | Todos os blocos acima | **500/500 iguais**, 0 `pageerror`, 0 404, 0 avisos no console |

## Controles plantados (7 distintos, 7/7 acusados)

1. **`X` (1 pixel magenta `#f0f`)**: acusado em **500/500** cenas RGBA.
2. **`E` (editor — seta segurada sem disparar remontagem em `editor.js`)**: acusado em imagem e estado (`cima4`, `freio-e-barreira`, `freio-barreira-queda`, `uso`).
3. **`F` (física — constante `FREIO` alterada em `fisica.js`)**: acusado em `freio-e-barreira` (25/41 página e 25/41 Worker) e `freio-barreira-queda` (33/49).
4. **`T` (física — turbo 1% mais forte em `fisica.js`)**: acusado em `tudo-caro` (6/37 página e 9/33 Worker).
5. **`B` (desenho — `COR_DA_BARREIRA` alterada em `desenho.js`, sem mudar física)**: acusado só em imagem RGBA em editor (21/24) e Testar 2D/3D (35/41 página e Worker, 30/49 queda).
6. **`Z` (grade adiada — célula corrompida em `confirmarCelula` de `fisica.js`)**: acusado em `freio-barreira-queda` (8/8) e `tudo-caro` (3/4 imagem, 2/4 estado).
7. **`P` (abertura — `modulepreload` apontando para `./arte-inexistente.js` em `index.html`)**: acusado com 404 em `abertura.jsonl`.

## Tempo (dimensionamento, A/B/B/A em CPU 4x, software)

Mediana de 2 blocos A/B/B/A (8 tomadas por pista; `Maratona` = `cima4` no editor e `cima4-corte` no Testar).

| Métrica | Maratona (load1 8,5–19,7) | Tudo Caro (load1 5,1–12,0) |
|---|---|---|
| Miniaturas (1ª abertura `#ed-tema`) | 1864 → 1590 ms (**1,17×**, −14,7%) | 2178 → 1663 ms (**1,31×**, −23,7%) |
| Miniaturas (2ª abertura `#ed-tema`) | 1923 → 377 ms (**5,10×**, −80,4%) | 2042 → 300 ms (**6,80×**, −85,3%) |
| Arrasto (1 peça, soltar até quadro) | 572 → 259 ms (**2,21×**, −54,8%) | 612 → 350 ms (**1,75×**, −42,8%) |
| Arrasto (grupo 10 peças, soltar até quadro) | 573 → 259 ms (**2,22×**, −54,9%) | 677 → 313 ms (**2,16×**, −53,7%) |
| Desfazer (`Ctrl+Z` até quadro) | 459 → 410 ms (**1,12×**, −10,7%) | 539 → 536 ms (**1,01×**, −0,6%) |
| 1º quadro do Testar (Rapier frio) | 4090 → 875 ms (**4,67×**, −78,6%) | 6046 → 1356 ms (**4,46×**, −77,6%) |
| 1º quadro do Testar (Rapier quente) | 3668 → 454 ms (**8,08×**, −87,6%) | 5830 → 983 ms (**5,93×**, −83,1%) |
| Recomeçar no Testar | 3365 → 340 ms (**9,91×**, −89,9%) | 4520 → 475 ms (**9,51×**, −89,5%) |

## O que NÃO foi provado aqui

- Desenho acelerado por GPU (esta bancada usa Chromium headless em software para comparação determinística RGBA).
- Navegadores fora do Chromium (Firefox, WebKit/Safari) e entrada por toque em tela móvel.
- Falhas simuladas de Worker (`teste-worker.js` caindo na abertura ou no meio da corrida) e queda de blocos dentro do Worker (o Testar público não expõe queda de blocos no Worker).

## Como repetir

```bash
RUN="systemd-run --user --slice=app-carga.slice --scope -q nice -n 15"
$RUN node bancada/v300-navegador/gude-abertura.mjs bancada/v300-navegador/dados/abertura.jsonl
$RUN node bancada/v300-navegador/gude-imagem.mjs editor bancada/v300-navegador/dados/img-editor-fb.jsonl --pista freio-e-barreira --mutante
$RUN node bancada/v300-navegador/gude-imagem.mjs testar bancada/v300-navegador/dados/img-testar-fb-pag.jsonl --pista freio-e-barreira --mutante
$RUN node bancada/v300-navegador/gude-imagem.mjs testar bancada/v300-navegador/dados/img-testar-fb-wrk.jsonl --pista freio-e-barreira --worker --mutante
$RUN node bancada/v300-navegador/gude-uso.mjs bancada/v300-navegador/dados/uso-pagina.jsonl --mutante
$RUN node bancada/v300-navegador/gude-uso.mjs bancada/v300-navegador/dados/uso-worker.jsonl --worker
$RUN node bancada/v300-navegador/gude-queda-grade.mjs bancada/v300-navegador/dados/queda-fb.jsonl --pista freio-barreira-queda
$RUN node bancada/v300-navegador/gude-tempo.mjs bancada/v300-navegador/dados/tempo-maratona.jsonl --pista maratona --blocos 2 --cpu 4
```
