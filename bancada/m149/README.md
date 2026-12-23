# M149: três contas em Node (23/12/2026)

arc (Ryzen 9 9950X3D, Windows, Node v26.12.1), prioridade BelowNormal, até 4 processos. Nada de produto mudou. O PC estava em uso por outras cargas: **tempos em ms são só dimensionamento**; contagens e memória não dependem disso.

V = d0b95eca (v2.97); A = `pr/preparar-pista` 75e4975b; B = A + `pr/reuso-editor` 389067ee; D = B + `pr/grade-fina` 77b641cd (as mesclas não têm conflito). P = d3f4d27f, C = ba4cb599. N = C sem comparar e sem devolver o chão; S = C sem comparar, devolvendo o chão.

## Repetir

```powershell
git show origin/aud/f144-navegador:bancada/f144-navegador/comum.mjs > bancada/m149/arvores/comum.mjs
git show origin/aud/f144-navegador:bancada/f144-navegador/editor-falso.mjs > bancada/m149/arvores/falso-original.mjs
$t = git merge-tree --write-tree origin/pr/preparar-pista origin/pr/reuso-editor
$ab = git commit-tree $t -p origin/pr/preparar-pista -p origin/pr/reuso-editor -m local
$abd = git merge-tree --write-tree $ab origin/pr/grade-fina
node bancada/m149/arvores.mjs $ab $abd
node bancada/m149/rodar.mjs <memoria|soltar|geometria|girar> bancada/m149/dados/<nome>.jsonl
```

Tabelas: `resumo-memoria.mjs`, `resumo-geometria.mjs`, `resumo-girar.mjs`. `girar` passa de 5 minutos: precisa da fila `carga-arc`.

## 1. Memória do preparo

MiB acima do editor aberto, heap + ArrayBuffers, depois do GC, 1.000 bolinhas, 3 processos por caso (variação de até 0,2):

| Pista | Versão | Na simulação | Simulação solta | De volta ao editor |
|---|---|---|---|---|
| Tudo Caro | V | 70,5 | 21,4 | 0,1 |
| Tudo Caro | A | 76,0 | 69,6 | 0,1 |
| Tudo Caro | B | 56,2 | 49,8 | **48,3** (30,1 + 18,2) |
| Tudo Caro | D | 43,6 | 37,2 | **35,7** (30,1 + 5,6) |
| Cima4 | V | 97,3 | 13,3 | 0,0 |
| Cima4 | A | 100,5 | 96,0 | 0,0 |
| Cima4 | B | 94,8 | 90,3 | 0,0 |
| Cima4 | D | 60,6 | 56,1 | 0,0 |

- Na Cima4 nada fica preso **porque ela passa do tamanho do campo**: o `externo.js` não reaproveita montagem com erro de campo. No site, o editor já recusa o Testar dela; aqui ele abre porque a sonda da F144 (`comum.mjs`) dispensa essa recusa. Uma pista desse porte dentro do campo prenderia **82,8** em B e **48,6** em D (caso «forcado»).
- Testar de novo não soma. Editar uma peça e redesenhar solta tudo.
- Voltar à **lista não solta**: `montagemCompleta = null` não basta. Continuam segurando a pista `analise`, `ultimoDesenho` e `camadasDoEditor` (a vista guarda a última pista desenhada). Só sumiu depois de desligar todas; a última testada foi `camadasDoEditor` (`dados/soltar.jsonl`, 3 de 3 em B e em D; caminho no heap por `quem-segura.mjs`). Na v2.97 a lista já segurava a montagem, mas sem o preparo.
- O Testar do roteiro copia o caminho do `externo.js`; não há desenho do Testar, canvas nem GPU na conta.

## 2. Cache de geometria

Zero limpezas em 62 pistas: 22 do acervo (3 a 45 chaves por montagem), 20 sorteadas encadeadas (213 a 235) e as mesmas 20 com a largura própria de cada peça, 200 diferentes (263 a 320). Vale para abrir, completa e rápida, 1ª e 2ª. Controle: limite 100, 200 e 250 no lugar de 400 acusa limpezas (no de 250, só nas pistas com mais de 250 chaves, como devia).

Limpeza só aparece mudando uma medida sem parar: a cada ~42 a 52 valores novos nas livres, e uma vez em ~356 a 386 na Cima4 e na Tudo Caro. Cada uma custa ~20 ms numa montagem rápida das livres e ~4 a 5 ms nas outras duas. Encerrada, como pede o brief.

## 3. Girar no sítio 1

30 pares P/C na ordem do navegador (20 com N e S). Todos os 112 processos terminam no mesmo estado. Mediana das diferenças C − P [IC 95%], ms:

| Sítio | reanalisar | lados | comparar | GC |
|---|---|---|---|---|
| 0 | +29,2 [+5,8..+38,3] | +4,4 [+2,9..+9,6] | +4,0 | +3,5 [+0,5..+5,8] |
| 1 | +11,5 [−9,3..+29,7] | +5,6 [+4,2..+9,1] | +4,0 | +0,6 [−3,5..+3,8] |
| 2 | −9,5 [−22,1..+1,6] | −3,7 [−6,1..−1,3] | +9,3 | −2,1 [−3,7..+0,4] |
| 3 | −14,3 [−29,3..−8,8] | −16,9 [−18,6..−14,7] | +4,4 | −3,9 [−6,2..+1,0] |

- **Comparação à toa: existe.** Nos sítios 0 e 1 a C compara (44.277 e 29.336 paredes novas e antigas, para 24.574 e 24.907), desiste e refaz todos os lados. São ~4 ms e ~5 MB; `lados` inteiro fica ~5 ms pior.
- **GC por guardar a montagem anterior: não apareceu.** No sítio 1, +0,6 ms com o zero no meio; guardar o chão (N → S), +1,8 [−1,3..+3,7].
- **Ordem dos sítios: não separada.** Só 6 dos 12 pares trocados foram gravados (4 e 2 por ordem), com faixas largas demais.
- **A piora de 17 a 53 ms não foi explicada.** No Node, o total do sítio 1 tem o zero dentro da faixa, e quem piora com clareza é o sítio 0, o contrário do navegador. A comparação explica só uma parte: ~5 ms sem o freio de CPU de 4x seriam da ordem de 20 ms com ele, e isso é extrapolação.
- No T1, a piora do sítio 1 está dentro de `reanalisar`, não no resto do quadro (`t1.mjs`).

A rodada parou no limite de 300 s do comando, com 112 de 124 processos, e a CPU durante ela não foi registrada (`dados/girar.carga.json`).

## Física

`conferir.mjs`, todas as referências da v2.97 contra a D: 57 de 57 idênticos (`dados/fisica-*.txt`).

## Medida no navegador que falta

Tudo Caro, placa, CPU 4x, P contra C, só o giro, com a ordem dos sítios sorteada por bloco e pelo menos 8 blocos; marcar `performance.now()` em volta de `ladosQueFicaram` e de `ladosDasParedes`, e gravar as coletas pelo trace `v8.gc`. Se a piora seguir o sítio 1 em qualquer posição, a ordem sai; se seguir a posição, é ela.
