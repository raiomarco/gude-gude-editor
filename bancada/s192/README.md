# S192 — Bancada de uso longo (v2.97 `d0b95eca` vs candidata `d9377623`)

Comparação da candidata `origin/aud/integracao-32` (`d9377623`, 24 PRs) contra a base `v2.97` (`d0b95eca`) no Chrome headless (`159.0.8154.113`, Windows/`arc`, prioridade `BelowNormal`, canvas em software) sob sessões longas sorteadas, ciclos de memória e pressão 3D com perda/restauração de contexto.

**Conclusão:** nenhum defeito de PR encontrado. Todas as 240 comparações de estado, toda a física e todos os testes de pressão e `contextlost` foram idênticos e sem erros; as 2 divergências de 37 px (`maior=1`) na Prova 1 foram reproduzidas pela própria `v2.97` contra ela mesma em 10 repetições cada; e a memória da candidata estabiliza completamente do ciclo 30 até o ciclo 120.

---

## 1. Prova 1 — 20 sessões sorteadas de 600 ações (12.000 ações totais)

- **Pistas iniciais (4 sessões cada):** `cima1`, `tudo-caro`, `canhoes-198`, `longa` (de `origin/aud/f144`) e `vazia`.
- **Ações exercitadas:** puxar peça, arrastar (mouse e teclas), girar, painel, apagar, desfazer/refazer em rajada, copiar/colar, trocar tema e nome, alternar setas, Testar em 2D e 3D (com queda/Recomeçar e sair no meio), checkpoint, voltar à lista e trocar de pista, importar código.
- **Resultado:**
  - **240/240** comparações de estado (a cada 50 ações: rascunho, análise, avisos, histórico, código gerado) **iguais**.
  - **0** divergências de assinatura de física em Testar 2D/3D e checkpoints.
  - **0** erros de console, exceções de página, promessas rejeitadas ou pedidos HTTP 404.
  - **58/60** capturas de tela (a cada 200 ações) idênticas pixel a pixel.

### Investigação dos 37 pixels (`s01` p600 e `s15` p400)

As únicas 2 diferenças de imagem da Prova 1 (`s01-cima1-101` no passo 600 e `s15-vazia-503` no passo 400) tinham exatamente **37 pixels** com `maior=1` (1/255) nos 4 cantos arredondados de um cartão `.ed-peca-h` em `#ed-biblioteca`. Sem alterar a regra de comparação, rodamos **10 repetições** `v2.97 × v2.97` (`VV`) e **10 repetições** `v2.97 × candidata` (`VC`) de cada sessão (`repetir-37px.mjs`, 20.000 ações extras):

| Sessão / Passo | `v2.97 × v2.97` (`VV`) | `v2.97 × candidata` (`VC`) | Caixa / Detalhe | Est / Fís / Erros |
|---|---:|---:|---|---:|
| `s15` (até p400) | **4/10** com 37 px (`maior=1`) | **4/10** com 37 px (`maior=1`) | `[133, 677, 236, 766]` | 0 / 0 / 0 |
| `s01` (até p600) | **3/10** com 37 px (`maior=1`) | **7/10** com 37 px (`maior=1`) | `[357, 677, 460, 766]` | 0 / 0 / 0 |

Como a própria `v2.97` contra ela mesma produz exatamente os mesmos 37 pixels (`maior=1`) na mesma caixa nas duas sessões (e nenhum dos 24 PRs alterou CSS ou `.ed-peca-h`), fica provado que se trata de variação do compositor de software do Chrome (mesmo fenômeno de `#ed-barra` em `aud/i184`).

---

## 2. Controles acusados

- **K1 (`K1_guardado_obsoleto`):** cache `montagemCompleta` adulterado para ignorar edições que mantêm o nº de blocos → **ACUSOU** no passo 20 (`difCampos: ["analise", "avisos"]`, `p1-controle-K1.json`).
- **K2 (`K2_vazar_canvas`):** vazamento plantado de 1 canvas `512×512` por ciclo → **ACUSOU** em 20 ciclos (+55 canvases vivos, +16,98 MB entre c5 e c20, `p2-controle-K2.json`).

---

## 3. Prova 2 — Memória com relógio real (60 ciclos e extensão a 120 ciclos + Heap Snapshots)

Rotação de 4 pistas (`cima1`, `tudo-caro`, `canhoes-198`, `longa`): abrir, editar, trocar tema (abrindo miniaturas), puxar peça e desfazer, Testar 3D (2 zooms) e 2D, sair e voltar à lista.

### Série estendida até 120 ciclos (`p2-120-V.json` vs `p2-120-C.json`, 0 erros em ambos)

| Ciclo | Última pista | V Heap (MB) | C Heap (MB) | V Canvases (MB) | C Canvases (MB) | V Ouv | C Ouv | V DOM | C DOM |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | inicio | 1,24 | 1,27 | 9 (0,55) | 9 (0,55) | 77 | 85 | 618 | 642 |
| 5 | cima1 | 16,29 | 9,28 | 44 (20,61) | 73 (29,45) | 125 | 139 | 781 | 840 |
| 10 | tudo-caro | 24,67 | 33,52 | 44 (20,79) | 105 (31,23) | 134 | 148 | 824 | 909 |
| 15 | canhoes-198 | 23,98 | 15,62 | 44 (20,80) | 113 (31,63) | 131 | 145 | 836 | 929 |
| 20 | longa | 23,58 | 32,14 | 44 (20,60) | 113 (31,44) | 134 | 148 | 830 | 941 |
| 25 | cima1 | 16,77 | 9,80 | 44 (20,60) | 113 (31,44) | 125 | 139 | 781 | 880 |
| 30 | tudo-caro | 32,53 | 58,32 | 44 (20,79) | 113 (31,62) | 131 | 145 | 807 | 900 |
| 35 | canhoes-198 | 31,52 | 40,39 | 44 (20,79) | 113 (31,62) | 131 | 145 | 834 | 927 |
| 40 | longa | 31,20 | 56,84 | 44 (20,60) | 113 (31,44) | 134 | 148 | 830 | 935 |
| 45 | cima1 | 24,36 | 34,55 | 44 (20,60) | 113 (31,44) | 125 | 139 | 781 | 880 |
| 50 | tudo-caro | 31,24 | 58,47 | 44 (20,79) | 113 (31,62) | 140 | 154 | 858 | 951 |
| 55 | canhoes-198 | 30,27 | 40,98 | 44 (20,79) | 113 (31,62) | 131 | 145 | 836 | 929 |
| 60 | longa | 29,83 | 57,00 | 44 (20,60) | 113 (31,44) | 134 | 148 | 830 | 941 |
| 70 | tudo-caro | 31,40 | 57,22 | 44 (20,79) | 113 (31,62) | 128 | 142 | 790 | 883 |
| 80 | longa | 29,93 | 55,59 | 44 (20,60) | 113 (31,44) | 134 | 148 | 830 | 941 |
| 90 | tudo-caro | 31,35 | 57,21 | 44 (20,79) | 113 (31,62) | 137 | 151 | 841 | 934 |
| 100 | longa | 29,95 | 55,63 | 44 (20,60) | 113 (31,44) | 134 | 148 | 830 | 941 |
| 110 | tudo-caro | 31,16 | 57,28 | 44 (20,79) | 113 (31,62) | 137 | 151 | 841 | 934 |
| 120 | longa | 30,00 | 55,71 | 44 (20,60) | 113 (31,44) | 134 | 148 | 830 | 941 |

*(A série original de 60 ciclos em `p2-memoria-{V,C}.json` teve comportamento idêntico: V 46 canvases/23,00 MB, heap 30,00 MB; C 111 canvases/29,04 MB, heap 57,55 MB.)*

### Patamar e o que segura a memória (provado via Heap Snapshots nos ciclos 10, 25, 30, 60 e 120)

- **Estabilização:** do ciclo 30 ao 120 (90 ciclos seguidos), **não há crescimento**: na candidata, `tudo-caro` fica em `58,32 → 57,28 MB` (`-1,04 MB`), `longa` em `56,84 → 55,71 MB` (`-1,13 MB`), `canhoes-198` em `40,39 → 39,69 MB`, `cima1` em `34,55 → 33,34 MB`; canvases ficam travados em **113 (31,44–31,63 MB)** desde o ciclo 15; ouvintes em **139–154** e DOM em **840–951** desde o ciclo 5. O snapshot total da candidata caiu de `88,87 MB` (1,46M nós) no c30 para `85,00 MB` (1,35M nós) no c120.
- **Causa do degrau único c25→c30 (em ambas as versões):** `sairDaConstrucao()` (`editor.js`) zera `rascunho` e `montagemCompleta`, mas não limpa `analise`/`ultimoDesenho` nem `camadasDoEditor.feita` (que guarda `feita.identidade = analise` em C e `feita.p = p` em V). Quando uma 2ª pista pesada (`tudo-caro`/`longa`) passa a ficar retida em `camadasDoEditor.feita` ao lado da pista atual em `analise`, o teto passa de **1** para no máximo **2 pistas** vivas simultaneamente — e nunca mais que 2 (o snapshot do c120 confirmou que a pista `@3459357` de c30/c60 já havia sido coletada e substituída por `@7424907`).
- **O que segura o delta de C sobre V (+25–27 MB de heap; +65–69 canvases / +6–11 MB):**
  1. `WeakMap dadosDasPistas` (`fisica.js`): guarda o `preparo` da física (`grade`, `gradeDosPisos`, `gradeDasParedes`, `gradeDosTurbos` em arrays/Maps ≈ 19–20 MB + `TypedArrays` `celulas.valores` ~4,6 MB, `celulas.feitas` ~1,1 MB, `pontasDasParedes` ~0,7 MB) por cada pista viva (~24,5 MB por pista pesada; máximo 2 entradas vivas no c30–c120, além dos 10,25 MB fixos do WASM do Rapier).
  2. Caches de canvas em `desenho.js` com teto rígido: `MINIATURAS` no teto **64** (`142×92`, 3,19 MB), `TEXTURAS_DO_TEMA` no teto **2** (5,00 MB) e `TEXTURAS_DO_PISO` (**1**, `256×256`, 0,25 MB).

---

## 4. Prova 3 — Pressão (1.000 bolinhas em 3D × 20 entradas + `contextlost`/`contextrestored`)

- **Parte A (relógio real, `tudo-caro`, 1.000 bolinhas em 3D, 20 entradas/saídas, perda/restauração nas entradas 7 e 14):**
  - 0 erros inesperados em V e C (ambas só registraram as 2 mensagens esperadas de `conferirCanvasDoTeste` durante a perda simulada), ambas recuperaram e renderizaram após restauração.
  - Memória totalmente plana da entrada 10 à 20: V `15,84 → 15,86 MB`, 36 canvases (`21,29 MB`), 117 ouvintes, 740 nós; C `32,20 → 32,23 MB`, 38 canvases (`22,54 MB`), 131 ouvintes, 766 nós.
- **Parte B (relógio controlado, `cima1`, `contextlost`/`contextrestored` no editor+temas e em 3D com 1.000 bolinhas):**
  - **5/5** imagens idênticas (`diffPixels=0`), mesma assinatura de física após restauração, 0 erros inesperados.

---

## 5. O que não foi provado (limites)

- **Modo Worker (`?worker=1`):** todas as provas rodaram no modo padrão (sem `?worker=1`, igual à `v2.97`); uso longo especificamente com `?worker=1` não foi exercitado nesta bancada.
- **Aceleração de GPU real / perda real de driver GPU:** o Chrome rodou headless com canvas em software (`--disable-accelerated-2d-canvas`) e `contextlost`/`contextrestored` simulados por evento + `isContextLost` + limpeza dos canvases vivos.
- **Modo interno do programa (com servidor local/persistência de arquivos) e outros navegadores** (Firefox/Safari/mobile) não foram cobertos.
- **Pistas além das 5 testadas** ou sessões acima de 600 ações contínuas sem sair à lista (embora a memória tenha sido provada até 120 ciclos completos).

---

## 6. Como reproduzir

```powershell
node bancada/s192/prova1-sessoes.mjs --paralelo 3
node bancada/s192/prova1-sessoes.mjs --controle
node bancada/s192/repetir-37px.mjs --sessao s15 --modo VV --inicio 1 --fim 10 --paralelo 3
node bancada/s192/repetir-37px.mjs --sessao s15 --modo VC --inicio 1 --fim 10 --paralelo 3
node bancada/s192/repetir-37px.mjs --sessao s01 --modo VV --inicio 1 --fim 10 --paralelo 3
node bancada/s192/repetir-37px.mjs --sessao s01 --modo VC --inicio 1 --fim 10 --paralelo 3
node bancada/s192/prova2-memoria.mjs --ciclos 60 --passo 5 --lado ambos
node bancada/s192/prova2-memoria.mjs --controle
node bancada/s192/prova2-120-heap.mjs --lado ambos --ciclos 120 --passo 5
node bancada/s192/prova3-pressao.mjs --entradas 20 --pista tudo-caro
node bancada/s192/resumo.mjs
```
