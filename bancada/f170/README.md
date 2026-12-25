# F170: varredura das pás só com as bolinhas em volta de cada roleta

Candidata: `v297/pas-casas` 0099a193, sobre a v2.97 `d0b95eca`. Só o `fisica.js`.

- `arc-2412.log`: 24/12/2026, 21h59 às 22h15, arc (Ryzen 9 9950X3D, Windows, Node), prioridade baixa. Primeiro os tempos (`pas-passo.mjs tempo`: ms por passo a partir do passo 300; `ganho` = mediana de (A + A2)/2 − B; `ruído` = mediana de |A − A2|). Depois a física (`conferir-cache.mjs`).
- No log faltam v296 (6 casos) e v297 (1 caso): as linhas se perderam na gravação simultânea. O cache mostra que as duas passaram às 22h14. Total: 57 casos iguais.
- Controle da física: bolinha empurrada 1e-6 px para o lado errado reprova em 2 dos 9 casos da `extra`.
- `pas-sorteio.mjs`, 4.000 cenas: 75.643 empurrões, 0 diferenças. Controles: `--sem-novas` (1 cena diferente) e `MUT=borda` (4 cenas diferentes).
- `pas-passo.mjs igual`: cima4 e tudo-caro (1.200 passos) e roletas (600), 1.000 bolinhas, iguais.
- Origem: perfil da A39 e revisão R171 (gemini-4-neon). O custo que a R171 achou com roletas lentas, caídas ou poucas foi tirado em 0099a193.
- Sem medida: navegador.
