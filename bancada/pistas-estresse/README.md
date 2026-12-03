# Pistas de estresse da v2.0

Os arquivos `.txt` abrem em **Abra um Código** no editor v2.0. Para regenerar os cinco traçados e conferir montagem, encaixes e leitura dos códigos, rode `node bancada/gerar-estresse.mjs`. A semente é `123456789`.

| Pista | Blocos além de 1 Começo e 1 Final | Caminho (px) | Caixa L × A (px) |
|---|---|---:|---:|
| [Tudo caro](tudo-caro.txt) | 28 roletas, 18 funis 3D, 18 de cada (salão, canhão, bifurcação, divisão, junção, caixa, bumper, turbo), 8 curvas | 303.071 | 31.805 × 25.710 |
| [Longa](longa.txt) | 188 zigue-zagues, 10 curvas | 325.712 | 29.755 × 26.656 |
| [Diagonal](diagonal.txt) | 198 retas | 43.674 | 31.703 × 31.703 |
| [Roletas](roletas.txt) | 187 roletas, 11 curvas | 341.653 | 29.154 × 24.623 |
| [Funis](funis.txt) | 186 funis 3D, 12 curvas | 423.548 | 30.316 × 27.420 |

Todos usam as 200 peças permitidas pelo editor. Em Tudo caro, os salões mantêm os 36 bumpers e caixas sobre o chão, e cada divisão se liga às duas entradas da junção. Longa, Roletas e Funis usam fileiras ligadas por curvas de 180°. Diagonal usa retas de 210 px a 45°. As roletas usam oito pás a 400°/s. Os funis alternam a mira e têm três pinos por bacia.

Os grupos de 4, 8, 16 e 198 canhões cobrem voos que se cruzam. Na pista de 198, o espaçamento entre os grupos foi reduzido de 9.000 para 6.750 px para caber no campo novo.

Nas referências, cada caso dura 60 s com 200 e 1.000 bolinhas, o que exercita a largada e o primeiro trecho alcançado. As duas diagonais sintéticas de `pistas-teste/` foram preservadas para reproduzir as medições históricas de preparação. A de 602 peças excede o limite de peças do editor e ambas excedem a área do campo da v2.0. A diagonal de 200 peças da tabela cobre o caso dentro do campo.

Os traçados e as medições da 1.95 continuam no commit `91b4bbe`.
