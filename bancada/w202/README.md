# W202: prova dos 24 PRs na v3.0 em Firefox e WebKit

- **Base (v3.0 pura):** `4c7ba5b6d39065fd809c0df58795f2675fa250b7`
- **Candidata (`origin/aud/v300-integracao`):** `70f84389d8508cc4ca39d7103f6864f7bf145e52` (os 24 PRs integrados)
- **Ambiente:** surge (Linux), contêiner oficial Playwright `mcr.microsoft.com/playwright:v1.65.1-noble` (`sha256:1507cbfc550a63a6b7396791ca4f00df17beb56342d2447b3f106c306f525579`, `--cpus 4 --memory 4g --network none`), **Firefox `159.0`** headless (WebRender por software) e **WebKit `27.2`** headless (Canvas 2D Cairo por software), 27/12/2026 (horário de Brasília, `America/Maceio`).
  - O WebKit do Playwright exige bibliotecas de sistema do Ubuntu 24.04 ausentes no host do surge; sem instalar nada no sistema, ambos os motores rodaram no contêiner oficial já presente na máquina.

## Resumo — Firefox `159.0` (PASSOU 100%)

| Bloco | Escopo | Resultado |
|---|---|---|
| 1. Editor | `cima4`, `tudo-caro`, `freio-e-barreira`, `freio-barreira-queda` (zoom, 3 temas, miniaturas 2×, 2 arrastos seguidos, seta segurada, Sentido da Pista, recusa do Testar na `cima4`) | **97/97** RGBA + estado iguais (0 ruído) |
| 2. Testar sem Worker | `cima4-corte`, `tudo-caro`, `freio-e-barreira`, `freio-barreira-queda` (com `--queda`: 2D/3D, largada, freio/pegadas no piche, barreira batendo e caindo, queda de blocos, zoom, troca de tema, recomeçar, checkpoint) | **156/156** RGBA + estado + assinatura física iguais (0 ruído) |
| 3. Testar com `?worker=1` | `cima4-corte`, `tudo-caro`, `freio-e-barreira`, `freio-barreira-queda` (2D/3D, freio, barreira, zoom, tema, recomeçar, checkpoint, assinatura do Worker) | **148/148** RGBA + estado + assinatura física iguais (0 ruído) |
| 4. Queda + grade adiada | `freio-barreira-queda` (quedas nos passos 360 e 500) e `tudo-caro` sem `requestIdleCallback` | **12/12** RGBA + estado iguais (0 ruído) |
| 5. Uso (gesto real mouse/teclado) | Arrastar 2× pista com freio+barreira, seta segurada, Ctrl+Z/Ctrl+Y, 1x..8x, «Gerar código» bloqueado e liberado só após teste completo com 300 bolinhas (página e `?worker=1`) | **38/38** RGBA + estado + código gerado byte-a-byte iguais (0 ruído) |
| 6. Abertura (`modulepreload`) | 12 módulos na raiz e em `/gude-gude-editor/`, sem e com `?worker=1` | **5/5 OK** (12/12 HTTP 200, 0 404, 0 `pageerror`, 0 console) |
| 7. Queda simulada de Worker | Worker falhando na abertura e no passo 60 em `freio-e-barreira` e `tudo-caro` (fallback para página + recomeçar) | **4/4 OK** (assinaturas idênticas à v3.0 pura: `4f9f78c8`, `e96535d9`, `b4c9b952`, `bf647a48`) |
| **Total Firefox** | Todos os blocos acima | **451/451** RGBA + estado + física iguais, **0** `pageerror`, **0** 404, **0** console |

## Resumo — WebKit `27.2` (PASSOU sem Worker; 15 cenas `?worker=1` com 1–16 px de artefato Cairo/DisplayList, estado/física/código 100% iguais)

| Bloco | Escopo | Resultado |
|---|---|---|
| 1. Editor | 4 pistas (idêntico ao Firefox) | **97/97** RGBA + estado iguais (0 ruído) |
| 2. Testar sem Worker | 4 pistas (`freio-barreira-queda` com `--queda`) | **156/156** RGBA + estado + assinatura física iguais (0 ruído) |
| 3. Queda + grade adiada | `freio-barreira-queda` e `tudo-caro` sem `requestIdleCallback` | **12/12** RGBA + estado iguais (0 ruído) |
| 4. Uso sem Worker | Gesto real mouse/teclado + código gerado byte-a-byte | **19/19** RGBA + estado + código gerado iguais (0 ruído) |
| **Subtotal sem Worker** | Blocos 1 a 4 | **284/284** RGBA + estado + assinatura física iguais (0 ruído) |
| 5. Testar com `?worker=1` | 4 pistas (`tudo-caro`: 33/33; `cima4-corte`: 29/33; `freio-e-barreira`: 32/41; `freio-barreira-queda`: 40/41) | **148/148** estado + assinatura física iguais; **134/148** RGBA idênticos; **14/148** com 1–16 px (detalhes abaixo); 1 ruído puro-vs-puro em `checkpoint largada, 3D` (1 px, Δ 1) |
| 6. Uso com `?worker=1` | Gesto real mouse/teclado + código gerado | **19/19** estado + código gerado byte-a-byte iguais; **18/19** RGBA idênticos (`15 testar velocidade 8x`: 1 px `(406,415)`, Δ máx 4) |
| 7. Abertura (`modulepreload`) | Raiz e `/gude-gude-editor/`, sem e com `?worker=1` | **5/5 OK** (12/12 HTTP 200, 0 404, 0 `pageerror`, 0 console) |
| 8. Queda simulada de Worker | Abertura e passo 60 em `freio-e-barreira` e `tudo-caro` | **4/4 OK** (assinaturas idênticas à v3.0 pura: `4f9f78c8`, `e96535d9`, `b4c9b952`, `91f675d8`) |
| **Total WebKit** | Todos os blocos acima | **451/451** estado + assinatura física + código iguais, **436/451** RGBA idênticos (284/284 sem Worker), **0** `pageerror`, **0** 404, **0** console |

## Cruzamento entre os 3 motores (Firefox × WebKit × Chromium)

Comparação dos marcos de simulação (`passos`, `chegaram`, `sairam`, `noFreio`, `batidasBarreira`, `barreirasCaidas`) e do fluxo de Uso (`gude-cruzar-motores.mjs`) entre `bancada/w202/dados` (Firefox `159.0` e WebKit `27.2`) e `bancada/v300-navegador/dados` (Chromium `159.0`):

- **8/8 corridas do Testar** (`freio-e-barreira`, `freio-barreira-queda`, `tudo-caro`, `cima4-corte`, sem e com `?worker=1`): marcos **100% idênticos** entre Firefox, WebKit e Chromium (`FF = WK = Chrome`).
- **2/2 provas de Uso** (página e `?worker=1`): código gerado (`114` letras, prefixo `JDAA6EuduOmN5DeozBkbhNRL`), passos em 1x..8x (`15, 30, 83, 120, 75`) e corrida completa de 300 bolinhas (`2013` passos, `270` chegaram, `30` saíram) **100% idênticos** nos três motores (`FF = WK = Chrome`).
- **Assinatura física (`worker-falha`):** na abertura (`freio-e-barreira` `4f9f78c8`, `tudo-caro` `b4c9b952`) e no passo 180 pós-falha (`freio-e-barreira` `e96535d9`), o hash físico de Firefox e WebKit coincide exatamente entre si e com a v3.0 pura.

## Diagnóstico WebKit `?worker=1` (pura vs pura e pausa assíncrona)

Em **todas** as cenas sem Worker (`V vs C`, 284/284 na bateria + 150/150 em 10 repetições de `webkit-sombra-taxas.json`), a candidata é **100% idêntica** à v3.0 pura em RGBA, estado e assinatura física (`0/10` diferenças em `freio-e-barreira`, `cima4-corte` e `tudo-caro`).

Com `?worker=1`, o estado, a assinatura física (`Object.is` em todos os corpos/bolinhas, `acumulado` e `cam`) e o código gerado são **100% idênticos** à v3.0 pura em 167/167 cenas, mas 15/167 cenas divergiram por **1 a 16 px** (de 1.024.000 px em `1280×800`). Para separar defeito de PR de artefato do rasterizador Cairo/DisplayList do WebKit `27.2` por software:

1. **Taxas em 10 repetições sem pausa efetiva (`webkit-sombra-taxas.json`):**
   - `tudo-caro` (5 cenas): `V vs V` **0/10**, `V vs C` **0/10**, `V vs W` **0/10** (0 px).
   - `freio-e-barreira`: `V vs V` **0/10**, `V vs C` **0/10**; `V vs W`: `largada, 2D` **6/10** (2 px, Δ 47), `largada, 3D` **9/10** (1 px, Δ 7), `passo 220, 3D` **9/10** (1 px, Δ 7); `largada, 3D de perto` e `passo 220, 2D`: **0/10**.
   - `cima4-corte`: `V vs V` **0/10**, `V vs C` **0/10**; `V vs W`: `largada, 3D` **10/10** (2 px `(597,422)` e `(737,451)`, Δ 3) e `passo 420, 3D` **10/10** (mesmos 2 px, Δ 3); demais cenas **0/10**.
   - Nota: a pausa de 1 `rAF` (`VP`) em `webkit-sombra-taxas.json` não disparou o flush do DisplayList do Cairo (`V vs VP` = 0/10), diferindo de uma quebra real de turno assíncrono (`setTimeout(25)` ou `postMessage` do Worker).
2. **Pausa assíncrona real na v3.0 pura (`VT` = pura com `setTimeout(25)` antes de cada `F.quadro`, sem alterar 1 linha do jogo):**
   - `webkit-barreira-perto.json` (`N=3`, `freio-e-barreira`):
     - `barreira batendo, 3D de perto`: `V vs VT` **1/3** (2 px, Δ 17), `V vs W` **1/3** (2 px, Δ 17), `VT vs W` **0/3** (0 px) — `W` e `VT` alternam entre os **exatos mesmos 2 hashes SHA-256** (`9f103f3544a35bd1` e `6414bbb4fb3de5b2`), **`todosWNaPura: true`**.
     - `zoom teste 3D medio`: `V vs VT` **3/3** (4 px, Δ 4), `V vs W` **0/3** (0 px), **`todosWNaPura: true`**.
   - `webkit-diag-pausa.json` (`N=10`, incluindo `Va vs Vb`, `VTa vs VTb`, `Wa vs Wb`, `V vs VT`, `V vs W`, `VT vs W` e verificação `Object.is` das bolinhas):
     - `freio-e-barreira` (`passosIguais: true`, `acumuladoIgual: true`, `camIgual: true`, `difBolinhas: 0`):
       - `largada, 2D`: `VV` 0/10, `VTVT` 0/10, `V_VT` **10/10 (2 px)**, `WW` 1/10 (2 px), `V_W` 2/10 (2 px), `VT_W` 8/10 (2 px), **`WNaPura: true`**
       - `largada, 3D` e `passo 220, 3D`: `VV` 0/10, `VTVT` 0/10, `V_VT` **10/10 (1 px)**, `WW` 4/10 (1 px), `V_W` 7/10 (1 px), `VT_W` 3/10 (1 px), **`WNaPura: true`**
     - `cima4-corte` (`passosIguais: true`, `acumuladoIgual: true`, `camIgual: true`, `difBolinhas: 0`):
       - `largada, 2D`: todas as taxas **0/10** (`0 px`), **`WNaPura: true`**
       - `largada, 3D` e `passo 220, 3D`: `VV` 0/10, `VTVT` 0/10, `V_VT` **10/10 (2 px)**, `WW` 0/10, `V_W` 10/10 (2 px), **`VT_W` 0/10 (0 px)**, **`WNaPura: true`**
     - `freio-barreira-queda` (`passosIguais: true`, `acumuladoIgual: true`, `camIgual: true`, `difBolinhas: 0`):
       - `largada, 2D`: `VV` 0/10, `VTVT` 0/10, `V_VT` **10/10 (1 px)**, `WW` 4/10 (1 px), `V_W` 7/10 (1 px), `VT_W` 3/10 (1 px), **`WNaPura: true`**
       - `largada, 3D`: **`VV` (pura vs pura) 3/10 (3 px)**, `VTVT` 0/10, `V_VT` 2/10 (3 px), `WW` 1/10 (3 px), `V_W` 1/10 (3 px), `VT_W` 1/10 (3 px), **`WNaPura: true`**
       - `passo 220, 3D`: `VV` 0/10, `VTVT` 0/10, `V_VT` **10/10 (1 px)**, `WW` 0/10, `V_W` 0/10, `VT_W` 10/10 (1 px), **`WNaPura: true`**
3. **Conclusão do diagnóstico WebKit:** em **11/11 cenas** diagnosticadas (`webkit-diag-pausa.json` + `webkit-barreira-perto.json`), **`todosWNaPura: true`** — **100%** dos quadros produzidos por `?worker=1` têm hash SHA-256 byte-a-byte idêntico ao da v3.0 pura (`V` ou `VT`), e todos os dados físicos (`Object.is` das bolinhas, `acumulado`, `cam`) são bit-a-bit idênticos (`difBolinhas: 0`). A divergência de 1–16 px no WebKit `?worker=1` é artefato de flush do DisplayList Cairo por software do WebKit `27.2` sob quebra de turno assíncrono (também observada na própria v3.0 pura sem pausa: `3/10` em `freio-barreira-queda` `largada, 3D` e 1× em `checkpoint largada, 3D`), não defeito dos PRs.

## Controles plantados (7 distintos — 7/7 acusados no Firefox e 7/7 no WebKit)

| Controle | Defeito plantado | Firefox `159.0` | WebKit `27.2` |
|---|---|---|---|
| `X` | 1 pixel magenta (`#f0f`) no canvas | **451/451** cenas | **451/451** cenas |
| `E` | Editor — seta segurada sem disparar remontagem (`editor.js`) | `editor-fb`: 2 img / 2 est; `uso-pag`: 1 img / 1 est | `editor-fb`: 2 img / 2 est; `uso-pag`: 1 img / 1 est |
| `F` | Física — constante `FREIO` alterada (`fisica.js`) | `fb-pag`: 25/41; `fb-wrk`: 25/41 (img + est) | `fb-pag`: 25/41; `fb-wrk`: 25/41 (img + est) |
| `B` | Desenho — `COR_DA_BARREIRA` alterada sem mudar física (`desenho.js`) | `editor-fb`: 21/24; `fb-pag`: 35/41; `fb-wrk`: 35/41 (só img, 0 est) | `editor-fb`: 21/24; `fb-pag`: 35/41; `fb-wrk`: 35/41 (só img, 0 est) |
| `T` | Física — turbo 1% mais forte (`fisica.js`) | `tc-pag`: 9/33; `tc-wrk`: 9/33 (img + est) | `tc-pag`: 9/33; `tc-wrk`: 9/33 (img + est) |
| `Z` | Grade adiada — célula corrompida em `confirmarCelula` (`fisica.js`) | `queda-fb`: 8/8; `queda-tc`: 3/4 img, 2/4 est | `queda-fb`: 8/8; `queda-tc`: 3/4 img, 2/4 est |
| `P` | Abertura — `modulepreload` quebrado (`./arte-inexistente.js`) | Acusado (HTTP 404 + erro de console) | Acusado (HTTP 404 + erro de console) |

## Defeitos encontrados na v3.0 pura

Nenhum defeito funcional encontrado na v3.0 pura (`4c7ba5b6`) durante esta bateria; o único desvio observado na pura foi o artefato de 1–3 px do rasterizador Cairo por software do WebKit `27.2` (reproduzido na v3.0 pura com pausa assíncrona `setTimeout(25)` e observado também sem pausa em `freio-barreira-queda`: `3/10` em `largada, 3D` de `webkit-diag-pausa.json` e 1× em `checkpoint largada, 3D` de `img-testar-fbq-wrk-webkit.jsonl`).

## O que NÃO foi provado aqui

- **Safari real em macOS/iOS** (aqui rodou WebKit `27.2` Linux/WPE/Cairo por software em contêiner Playwright).
- **Renderização acelerada por GPU** (ambos os motores rodaram por software para comparação determinística RGBA).
- **Entrada por toque / telas móveis** e **`devicePixelRatio = 2`** (todas as cenas desta bancada rodaram em `1280×800`, DPR 1).
- **Queda de blocos dentro do Worker** (o Testar público não expõe queda de blocos no Worker).
- **WebKit nativo no host do surge** (faltam bibliotecas Ubuntu 24.04 no host; rodou no contêiner oficial Playwright).
- **Benchmark de tempo** (já medido no Chromium em `bancada/v300-navegador`; esta frente é prova de paridade funcional e visual em Firefox e WebKit).

## Como repetir

```bash
# Bateria completa (18 provas por motor: abertura, editor, Testar pag/wrk, queda/grade, uso pag/wrk, worker-falha)
bash bancada/w202/gude-bateria.sh firefox
bash bancada/w202/gude-bateria.sh webkit

# Diagnóstico de taxas no WebKit (pura síncrona vs pausa assíncrona vs Worker)
bash bancada/w202/gude-rodar-docker.sh bancada/w202/gude-webkit-sombra.mjs bancada/w202/dados/webkit-sombra-taxas.json --n 10 --pistas freio-e-barreira,cima4-corte,tudo-caro
bash bancada/w202/gude-rodar-docker.sh bancada/w202/gude-webkit-diag.mjs bancada/w202/dados/webkit-diag-pausa.json --n 10
bash bancada/w202/gude-rodar-docker.sh bancada/w202/gude-webkit-barreira.mjs bancada/w202/dados/webkit-barreira-perto.json --n 3

# Resumo consolidado e cruzamento físico entre Firefox, WebKit e Chromium
node bancada/w202/gude-resumo.mjs bancada/w202/dados
node bancada/w202/gude-cruzar-motores.mjs bancada/w202/dados bancada/v300-navegador/dados
```
