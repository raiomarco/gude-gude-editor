# F77 · Porte da máscara local da sombra da plataforma para a v2.9

Porte do commit `a7521bf` (F76) para a v2.9 otimizada (`0fb1ad8`) e para a página comparadora (`93d2b32`), alterando somente `desenho.js` (+56/−9 linhas). Em janela no software, o ajuste ganhou **41,2% a 92,5% de FPS** e reduziu o **p95 em 50,7% a 67,5%**, todos acima do A/A. Física (44/44) e imagem (6.600/6.600 quadros 3D em software e na RTX, além de 178/178 cortes na camada) ficaram idênticas à v2.9 (`a174470`).

Bancada executada em 07–08/12/2026 no surge, com Chromium 159.0.8154.6 e Node v26.13.1.

## Entregas locais (sem push)

| Entrega | Branch | Commit | Base | Escopo |
| --- | --- | --- | --- | --- |
| Editor otimizado | `otimizado-2.9-sombra` | `8f90a09` | `0fb1ad8` (`otimizado-2.9`) | `desenho.js` (+56/−9) |
| Página comparadora | `pages-2.9-sombra` | `3305780` | `93d2b32` (`pages-2.9`) | `otimizado/desenho.js` (+56/−9, idêntico byte a byte a `8f90a09:desenho.js`) |
| Auditoria e evidências | `aud/f77-sombra-2.9` | esta branch | `240b787` (`bancada-2.9`) | `bancada/f77-sombra-2.9/` |

## O que muda

Nos cortes da queda em `tirarBlocoDoDesenho`, quando a sonda `usaRasterDeCobertura` identifica o raster de software conhecido, o desvio do filtro é ≤ 1,53 px na camada e o recorte original ocupa pelo menos 10% da camada, preenchimento e os dois traços (`2 × BEIRADA` e `3 × raio`) são rasterizados sem filtro na máscara `sp.mascara` com a origem do canvas inteiro, e `blur()` + `destination-out` são aplicados só na cópia local em coordenadas inteiras. Fora dessa faixa (incluindo a RTX e cortes pequenos), vale o caminho anterior. `liberarDesenho` zera `d.sombraDaPlataforma?.mascara`.

## Provas de física e imagem

- **Física (Node na CPU 18):** **44/44** casos idênticos à referência da v2.9 (`a174470`), cobrindo base (8), extra (9), estresse (10), queda (16) e botão-e-porta (`febbbcf1`). [Log da física](evidencias/fisica-node.log.gz)
- **Camada integral da sombra (software, 178 cortes contra `0fb1ad8`):** **178/178** cortes com zero pixels diferentes. No visual padrão, a máscara rodou em 42/45 cortes da Maratona (mediana 85,1 → 14,2 ms) e 33/44 da Tudo Caro (62,2 → 13,0 ms). No visual alternativo (plataforma 78, lateral −0,4, luz 227°), rodou em 0/89 cortes (respeitando o limite de 1,53 px). [Prova da camada](evidencias/prova-camada.jsonl.gz) · [Resumo](evidencias/camada-resumo.jsonl)
- **Matriz RGBA 3D contra a v2.9 (`a174470`):** 5 tamanhos (320×239, 585×464, 911×697, 1280×720 e 1920×1080 CSS), DPR 1 e 2, Maratona e Tudo Caro com cortes (4 cortes + 15 quadros após corte em piso ocupado) e controles sem cortes, relógio interno fixo em 2 e 9 ms, mantendo o canvas desde a abertura até o fim (inclusive Tudo Caro com cortes na RTX), revalidada contra as referências da v2.9 gravadas em `origin/aud/otimizado-2.9` (`f73-app-{b,rtx}.jsonl.gz`, duas corridas concordantes de `a174470`).

| Raster | Casos | Com cortes (RGBA / física) | Sem cortes (RGBA / física) | Total | Aberturas iguais | Cortes conferidos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Software (SwiftShader, CPUs 20–27) | 40 | 1.800/1.800 | 1.500/1.500 | **3.300/3.300** | 40/40 | 80 |
| RTX 4090 Laptop (X11/Xvfb, CPUs 4–11) | 40 | 1.800/1.800 | 1.500/1.500 | **3.300/3.300** | 40/40 | 80 |

[Software com cortes](evidencias/prova-b-queda.jsonl.gz) · [Software controles](evidencias/prova-b-normal.jsonl.gz) · [RTX com cortes](evidencias/prova-rtx-queda.jsonl.gz) · [RTX controles](evidencias/prova-rtx-normal.jsonl.gz) · [Resumo](evidencias/prova-resumo.jsonl)

## Medição de desempenho (3 pares com A/A)

Comparação de `otimizado-2.9-sombra` (`8f90a09`) contra `otimizado-2.9` (`0fb1ad8`) com `?worker=1`, 1.000 bolinhas, 1280×720 CSS, DPR 1, nos perfis B (CPU 4× + software) e C (CPU 6× + software). Ganho em negrito indica mediana acima do A/A máximo do respectivo caso.

### Janela (6,2 s por tomada, mínimo de 2 cortes)

| Perfil | Pista | FPS, base → candidata | Ganho FPS | A/A FPS | p95, base → candidata | Redução p95 | A/A p95 | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 2,98 → 4,68 | **+48,0%** | 23,4% | 1.605 → 736 ms | **50,7%** | 31,2% | 3/3 |
| B | Tudo Caro | 2,57 → 3,87 | **+41,2%** | 18,2% | 2.207 → 986 ms | **55,3%** | 13,1% | 3/3 |
| C | Maratona | 2,51 → 3,98 | **+58,4%** | 4,9% | 2.142 → 733 ms | **65,8%** | 18,5% | 3/3 |
| C | Tudo Caro | 1,59 → 2,74 | **+92,5%** | 27,0% | 3.380 → 1.062 ms | **67,5%** | 22,1% | 3/3 |

[Janela B](evidencias/janela-b.jsonl.gz) · [Janela C](evidencias/janela-c.jsonl.gz)

### Fita inteira (18 quadros com 2 cortes por tomada)

| Perfil | Pista | Tempo por quadro, base → candidata | Redução | A/A | Redução nos quadros com corte | A/A nos cortes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 111,4 → 118,7 ms | −0,1% | 8,7% | +1,7% | 7,1% |
| B | Tudo Caro | 113,8 → 119,9 ms | −5,2% | 8,7% | −10,8% | 16,5% |
| C | Maratona | 151,7 → 149,8 ms | **+1,3%** | 0,5% | −0,4% | 3,8% |
| C | Tudo Caro | 182,4 → 181,8 ms | −2,7% | 2,9% | −10,9% | 5,3% |

Na fita curta de 18 quadros, os dois cortes agendados ocupam menos de 10% da camada e seguem pelo caminho da F72 (mesmo comportamento da F76); na fita inteira, os tempos ficaram dentro do A/A (exceto Maratona em C, com +1,3% contra A/A de 0,5%). Nos 2 quadros com corte da Tudo Caro em C houve variação de −10,9% (A/A de 5,3%, 1/3 par melhor), sem impacto na janela real onde os cortes grandes dominam e o p95 cai 67,5%.

[Fita B](evidencias/fita-b.jsonl.gz) · [Fita C](evidencias/fita-c.jsonl.gz) · [Resumo dos tempos](evidencias/tempo-resumo.jsonl) · [Resumo dos cortes](evidencias/cortes-resumo.jsonl)

## Fora do escopo

- A bateria separada de iframes e editor da página (`pages-2.9-sombra`) não foi reexecutada porque `pages-2.9` já foi validada em `aud/otimizado-2.9` (`c31d9cb`) e `pages-2.9-sombra` altera exclusivamente `otimizado/desenho.js` de forma byte a byte idêntica a `otimizado-2.9-sombra`, com impacto restrito a `tirarBlocoDoDesenho` e `liberarDesenho` no 3D em software.

## Como repetir

```bash
tmp_f77=$(mktemp -d /tmp/gude-f77.repetir.XXXXXXXX)
bash bancada/f77-sombra-2.9/preparar.sh "$tmp_f77"
roteiro="$tmp_f77/bancada/3d-perfil-2"

rodar() {
  local nome=$1 modo=$2 perfil=$3 ref=$4
  shift 4
  systemd-run --user --wait --collect --unit="gude-f77-$nome" \
    --working-directory="$PWD" "$@" \
    -p "StandardOutput=append:$tmp_f77/$nome.jsonl" \
    -p "StandardError=append:$tmp_f77/$nome.err" \
    /usr/bin/bash "$roteiro/executar.sh" "$modo" "$perfil" "$tmp_f77" "$ref"
}

rodar fisica fisica b otimizado-2.9-sombra

patch -s -d "$roteiro" -p0 < "$tmp_f77/prova-camada.patch"
rodar prova-camada sombra b otimizado-2.9-sombra
patch -s -R -d "$roteiro" -p0 < "$tmp_f77/prova-camada.patch"

for perfil in b rtx; do
  for fase in queda normal; do
    rodar "prova-$perfil-$fase" prova "$perfil" otimizado-2.9-sombra \
      --setenv="F75_REFERENCIA=$tmp_f77/ref-$perfil.jsonl" \
      --setenv=F75_PROVA_PISO_OCUPADO=1 \
      --setenv=F75_TAMANHOS=320x239,585x464,911x697,1280x720,1920x1080 \
      --setenv="F75_FILTRO=$fase"
  done
done

for perfil in b c; do
  rodar "janela-$perfil" janela "$perfil" otimizado-2.9-sombra \
    --setenv=F75_FILTRO=queda --setenv=F75_PARES=3 --setenv=F75_MS=6200
  rodar "fita-$perfil" fita "$perfil" otimizado-2.9-sombra \
    --setenv=F75_FILTRO=queda --setenv=F75_PARES=3 --setenv=F75_QUADROS=18
done
```
