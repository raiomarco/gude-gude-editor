# Z206: diagnóstico completo das 15 cenas WebKit `?worker=1` da W202

- **Base (v3.0 pura):** `4c7ba5b6d39065fd809c0df58795f2675fa250b7`
- **Candidata (`origin/aud/v300-integracao`):** `70f84389d8508cc4ca39d7103f6864f7bf145e52`
- **Origem auditada:** `origin/aud/w202` (`cbcb5e1a`, `bancada/w202/dados/`)
- **Ambiente:** surge (Linux), contêiner oficial Playwright `mcr.microsoft.com/playwright:v1.65.1-noble` (`--cpus 4 --memory 4g --network none`), **WebKit `27.2`** headless (Cairo 2D por software), `1280×800`, DPR 1, 27/12/2026 (horário de Brasília, `America/Maceio`).

## 1. Auditoria da conta W202 (não faltavam 4 — faltavam 11 cenas exatas)

Pelos dados brutos (`dados/auditoria-w202.json`, gerado por `gude-auditar-w202.mjs`), nas 167 cenas WebKit com `?worker=1` da W202 houve exatamente **15 cenas** com divergência RGBA `V vs C` (além de 1 ruído puro-vs-puro `V vs V2` em `freio-barreira-queda | checkpoint largada, 3D` onde `V === C`):

- A subtração aparente `15 − 11 = 4` **não fechava**, porque as 11 cenas diagnosticadas na W202 (`webkit-diag-pausa.json`: 9; `webkit-barreira-perto.json`: 2) **não eram um subconjunto das 15**:
  - **4** das 11 nem estavam entre as 15 divergentes (`cima4-corte | largada, 2D`, `cima4-corte | passo 220, 3D`, `freio-barreira-queda | largada, 3D` e `passo 220, 3D`);
  - apenas **4** das 15 haviam sido diagnosticadas no fluxo exato (`cima4-corte | largada, 3D`, `freio-e-barreira | largada, 2D`, `freio-e-barreira | largada, 3D`, `freio-barreira-queda | largada, 2D`);
  - **3** das 15 tinham apenas aproximações com sequência de passos ou câmera diferente (`freio pegadas no piche, 3D` via `ateExato(220)`; `barreira batendo, 3D de perto` via `ateExato(420)` que deu 2 px em vez dos 16 px `[827..830, 305..308]`; `zoom teste 3D medio` no passo 420 `zoom 0.45` que deu `V_W = 0/3` em vez dos 2 px `(589,417..418)`);
  - **8** das 15 não haviam entrado nos diagnósticos (7 outros momentos 3D de `cima4-corte` e `freio-e-barreira` + `uso | 15 testar velocidade 8x`).
- Por segurança, a Z206 reexecutou **todas as 15 cenas no fluxo exato** de `gude-imagem.mjs` e `gude-uso.mjs` (`dados/webkit-diag-15.json`, `N = 5` pares = 10 execuções de `V`, 10 de `VT` e 10 de `W` por cena) e reproduziu **15/15** com a contagem de pixels e caixa exatas da W202.

## 2. Resultado nas 15 cenas exatas, `Object.is` e causa

| # | Fluxo / Cena | Pixels (`V vs W`) | Status W202 | Aparece na v3.0 pura? | `Object.is` | Causa (provado vs hipótese) |
|---|---|---|---|---|---|---|
| 1 | `cima4-corte` \| `largada, 3D` | 2 px `(597,422)`, `(737,451)` Δ3 | exata | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** 2 px na borda 3D do ladrilho em cache (iguais em `VT`). |
| 2 | `cima4-corte` \| `logo depois de largar, 3D` | 2 px `(597,422)`, `(737,451)` Δ3 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D em cache da cena 1. |
| 3 | `cima4-corte` \| `meio, 3D` | 2 px `(597,422)`, `(737,451)` Δ3 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D em cache da cena 1. |
| 4 | `cima4-corte` \| `recomecado, 3D` | 2 px `(597,422)`, `(737,451)` Δ3 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D em cache da cena 1. |
| 5 | `freio-e-barreira` \| `largada, 2D` | 2 px `(151,349)` Δ28, `(198,436)` Δ47 | exata | **Sim** (`W ∈ {V, VT}`, SHA igual) | 0 dif | **Provado:** 2 px de anti-aliasing de bolinhas 2D em `#teste-tela` (`toDataURL` idêntico a `VT25`). |
| 6 | `freio-e-barreira` \| `largada, 3D` | 1 px `(608,411)` Δ7 | exata | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** 1 px `(146,469)` no ladrilho 3D `-1\|1\|-1` (mundo `1308,-94`, curva da parede), igual em `VT25`/`VT0`. |
| 7 | `freio-e-barreira` \| `logo depois de largar, 3D` | 1 px `(608,411)` Δ7 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D `-1\|1\|-1` da cena 6. |
| 8 | `freio-e-barreira` \| `freio pegadas no piche, 3D` | 1 px `(608,411)` Δ7 | aprox. | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D `-1\|1\|-1` da cena 6. |
| 9 | `freio-e-barreira` \| `barreira batendo, 3D` | 1 px `(608,411)` Δ7 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D `-1\|1\|-1` da cena 6. |
| 10 | `freio-e-barreira` \| `barreira batendo, 3D de perto` | 16 px `[827..830, 305..308]` Δ18 | aprox. | **Sim (por pixel)** — os 16 px vêm idênticos em `VT25`/`VT0` (`ladrilho -1\|1\|-1`); ver nota abaixo | 0 dif | **Provado:** é o **mesmo 1 px** `(146,469)` do ladrilho `-1\|1\|-1` reescalado 2× com filtro bilinear (`sondaCamada`: só 1/22 ladrilhos difere, em 1 px). `VT25`/`VT0` ainda trocam 1–2 px extras no canhão/bumper `(1242,369)` e `(747,376)` onde `W` ficou igual a `V`. |
| 11 | `freio-e-barreira` \| `meio-fim, 3D` | 1 px `(608,411)` Δ7 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif\* | **Provado:** mesmo ladrilho 3D `-1\|1\|-1` da cena 6. |
| 12 | `freio-e-barreira` \| `zoom teste 3D medio` | 2 px `(589,417..418)` Δ14 | aprox. | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif\* | **Provado:** mesmo ladrilho 3D `-1\|1\|-1` da cena 6 (`zoom 0.42`, `toDataURL` `VT25_W=0`). |
| 13 | `freio-e-barreira` \| `recomecado, 3D` | 1 px `(608,411)` Δ7 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** mesmo ladrilho 3D `-1\|1\|-1` da cena 6 (mantido após Recomeçar). |
| 14 | `freio-barreira-queda` \| `largada, 2D` | 1 px `(237,346)` Δ26 | exata | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** 1 px de anti-aliasing de bolinha 2D em `#teste-tela`, igual em `VT`. |
| 15 | `uso` \| `15 testar velocidade 8x` | 1 px `(406,415)` Δ4 | ausente | **Sim** (`VT_W=0/5`, SHA igual) | 0 dif | **Provado:** 1 px na borda curva da poça de freio 2D (`mundo 547.5,-79.1`), igual em `VT`. |

\* Nota sobre `Object.is` em `meio-fim, 3D` e `zoom teste 3D medio`: na primeira corrida (`webkit-diag-15.json`), o comparador comparou o objeto `b.chegada` por identidade de referência (`119` e `140` bolinhas chegadas + 1 `b.quique` expirado), apesar de `hashFisica` idêntico; o comparador foi corrigido para comparar os campos escalares de `b.chegada` (`passo, vx, vy`) e `gude-diag-foco.mjs` (`dados/webkit-diag-foco.json`) confirmou **`Object.is` = 0 diferenças** em `meio-fim, 3D` (`119` chegadas) e `zoom teste 3D medio` (`140` chegadas), fechando **15/15** com 0 diferenças físicas e de estado.

### Separação provado vs hipótese

- **Provado:**
  1. **Nenhum dos 15 desvios vem de defeito no nosso Worker ou PRs.** Todas as 15 cenas têm física e estado 100% idênticos por `Object.is`. Em 14/15 cenas, a v3.0 pura com pausa assíncrona (`setTimeout(25)` ou até `setTimeout(0)`) gera exatamente o mesmo hash SHA-256 byte-a-byte de `?worker=1`.
  2. Na 15ª cena (`barreira batendo, 3D de perto`), a sonda de camada (`dados/webkit-diag-foco.json`) provou que o bloco 4×4 de 16 px `[827..830, 305..308]` não é um defeito separado: os 22 ladrilhos 3D só diferem em **1 único pixel** `(146,469)` do ladrilho `-1|1|-1` (exatamente o mesmo pixel da cena `largada, 3D`, idêntico em `VT25` e `W`), que o `drawImage` bilinear 2× de fallback espalha em 4×4 pixels na tela. Os 1–2 pixels extras que separaram o SHA-256 de `VT25`/`VT0` do de `W` ficam na boca do canhão `(1242,369)` e no bumper `(747,376)` (já vistos na pura com pausa em `webkit-barreira-perto.json`), onde `W` permaneceu idêntico a `V` (pura síncrona) porque a janela adiantada do Worker serviu os passos daquela foto sem espera assíncrona.
  3. A diferença nasce **dentro do buffer 2D do `<canvas>`** (`tela.toDataURL()` e `ladrilho.toDataURL()`), não no `page.screenshot()` nem na composição DOM, e é disparada por uma simples quebra de macrotarefa (`setTimeout(0)` dá o mesmo resultado que `setTimeout(25)`, enquanto `VTwin` sem pausa no quadro da rasterização fica igual a `V`).
- **Hipótese:**
  - O gatilho interno exato dentro do backend Cairo/DisplayList por software do WebKit `27.2` (Linux/WPE) que altera 1–2 pixels de anti-aliasing de borda/curva entre execuções síncronas no mesmo turno JS e execuções separadas por quebra de macrotarefa não foi inspecionado no código C++ do WebKit.

## 3. Controle plantado (1 pixel fora do padrão)

- **Mutante `K` (`Wp`):** 1 único pixel alterado em `(640, 400)` em `externo.js` (`globalCompositeOperation = "difference"`, `rgb(5,5,5)`, Δ ≤ 5 por canal, física `Object.is` 100% intacta).
- **Resultado:** acusado como **NÃO vindo da v3.0 pura** (`todosWpNaPura = false`, `ctrlAcusado = true`) em **15/15 cenas** (`webkit-diag-15.json`) e **6/6 cenas** (`webkit-diag-foco.json`), com distância mínima de 1 pixel exatamente em `(640, 400)` nas 14 cenas de SHA fechado e 2 pixels (`(640,400)` + `(1242,369)`) em `barreira batendo, 3D de perto`.

## 4. O que NÃO foi provado aqui

- **Safari real em macOS/iOS** ou **renderização acelerada por GPU** (rodou apenas WebKit `27.2` Linux/Cairo por software no contêiner Playwright).
- **SHA-256 exato único da cena 10 (`barreira batendo, 3D de perto`) numa única corrida da v3.0 pura** (os 16 px `[827..830, 305..308]` apareceram idênticos em `VT25`/`VT0` e o restante da imagem — incluindo `(1242,369)` e `(747,376)` — apareceu idêntico em `V`, mas nenhuma das 3 pausas testadas pausou exatamente em `largada, 3D` sem pausar em `barreira batendo, 3D de perto`).
- **Inspeção do código C++ do WebKit/Cairo** para identificar o commit/caminho exato do DisplayList.
- **Telas com `devicePixelRatio = 2`** ou entrada por toque.

## 5. Como repetir

```bash
# 1. Auditoria da conta e das 15 cenas nos dados brutos da W202
node bancada/z206/gude-auditar-w202.mjs

# 2. Diagnóstico completo nas 15 cenas exatas + controle plantado de 1 px
bash bancada/z206/gude-rodar-docker.sh bancada/z206/gude-diag-15.mjs bancada/z206/dados/webkit-diag-15.json --n 5 --nctrl 2

# 3. Sonda focada em freio-e-barreira (padrões de pausa, toDataURL/ladrilhos e Object.is)
bash bancada/z206/gude-rodar-docker.sh bancada/z206/gude-diag-foco.mjs bancada/z206/dados/webkit-diag-foco.json --n 2
```
