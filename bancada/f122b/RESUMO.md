# F122b · Cores do canhão sob demanda no arc

AMD Ryzen 9 9950X3D 16-Core Processor, Windows x64, Node v26.12.1, Edge 159.0.4402.72 headless via Playwright Core 1.66.1.
ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 (0x00002B85) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.16.1664). Canvas 2D e rasterização acelerados confirmados por CDP.
Prioridade BelowNormal e afinidade nos 24 primeiros processadores lógicos de 32.

CPU total nas rodadas válidas, incluindo a bancada, com mediana de 18,13% e máximo de 29,70%.
Pelos deltas de os.cpus(), amostrados após o primeiro quadro e o lote de 14 quadros, com mínimo de 1.000 ms de CPU agregados.
Descartamos o trio inteiro se alguma amostra passou de 30%. Os 28 trios descartados permanecem no JSONL.

Tempos em ms. Em cada rodada A/B/A′, M = (A + A′)/2. As colunas trazem medianas independentes dos tempos, do ganho 100 × (M − B)/M e do ruído 100 × |A − A′|/M. Favoráveis contam B < M. Só há ganho acima do ruído quando a mediana do ganho supera a do A/A.

## F122b · Cores do canhão · d0b95ec → 4a5da51

| Pista | Medida | A | A′ | B | Ganho | A/A | Favoráveis | Passa? |
|---|---|---:|---:|---:|---:|---:|---:|---|
| 198 canhões | 1º quadro 3D | 827,60 | 837,85 | 846,55 | -1,97% | 3,72% | 9/24 | Não |
| 198 canhões | Por quadro | 178,00 | 175,50 | 145,25 | 17,24% | 3,53% | 24/24 | Sim |
| Tudo Caro | 1º quadro 3D | 263,15 | 257,60 | 281,05 | -6,28% | 6,21% | 6/24 | Não |
| Tudo Caro | Por quadro | 35,85 | 36,10 | 32,92 | 9,27% | 3,44% | 22/24 | Sim |

## Leitura desta coleta

A candidata 4a5da51 (origin/v297/cores-canhao, dois commits sobre d0b95ec: 5ac40ee + 4a5da51) foi medida em 24 rodadas válidas A/B/A′ por pista (ampliadas de 12 para 24 porque nas 12 iniciais o 1º quadro da Tudo Caro ficou a 0,20 p.p. do A/A).

No primeiro quadro 3D, a piora em Tudo Caro permaneceu praticamente inalterada frente à F122 (−6,28% contra −6,56% com 5ac40ee; 6/24 favoráveis, ou 18/24 mais lentas) e continuou ligeiramente acima do ruído A/A (6,28% contra 6,21%, repetindo o padrão nas duas metades: −6,28% vs 6,08% em 1–12 e −6,46% vs 6,27% em 13–24). Em 198 canhões, o primeiro quadro ficou dentro do ruído (−1,97% contra A/A de 3,72%, 9/24 favoráveis).

No desenho em regime (Por quadro), o ganho acima do ruído se manteve nas duas pistas: 17,24% em 198 canhões (24/24 favoráveis, A/A 3,53%, no mesmo patamar dos 17,83% da F122) e 9,27% em Tudo Caro (22/24 favoráveis, A/A 3,44%, ainda sólido acima do ruído, embora menor que os 13,45% medidos com 5ac40ee).

## Como medir de novo

Reaproveita os scripts de bancada/f122/ (rodar.ps1 sem alterações e medir.mjs parametrizado para aceitar base, candidata, saída e número de rodadas mantendo os padrões da F122).

Em uma pasta vazia, use worktrees irmãs chamadas out (esta branch), d0b95ec e 4a5da51 (revisões homônimas). Na pasta mãe execute npm.cmd install --ignore-scripts playwright-core@1.66.1. Em out/bancada/f122b, guarde o JSONL anterior fora da pasta para iniciar outra coleta. Execute em PowerShell 7 x64:

~~~powershell
pwsh -NoProfile -File ../f122/rodar.ps1 F117 d0b95ec 4a5da51 ../f122b/brutos.jsonl 24
node resumir.mjs
~~~

O roteiro retoma rodadas faltantes, usa o Edge instalado e lê as pistas de bancada/pistas-estresse em 035ccbe6, ancestral de origin/aud/f117b, com 1.000 bolinhas. Segue exatamente o método da F122/F109b (4 quadros de aquecimento por módulo, CPU 4× mais lenta via CDP, desenho novo e coleta de lixo antes do primeiro quadro, 1280 × 720, DPR 1, zoom 0,65 no primeiro e alternado com 0,42 em regime, mediana dos últimos 8 de 14 quadros).
