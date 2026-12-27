# A201 · O que pesa na v3.0

**Prioridade para o checkpoint.** Na Tudo Caro, a v3.0 pura levou 1.217 ms para achar 500 lugares contra 457 ms na v2.97, que só achou 320. Com os 24 PRs, essa busca ocupou 97,7% da troca de bandeira. O filtro por célula reduziu a ação no Chrome de 1.633 para 127 ms. Ganho nos três blocos em cada uma das quatro pistas.

## Protótipos sobre 70f84389

| Branch | Commit | Linhas | Efeito A/B/B/A | Decisão |
|---|---|---|---|---|
| v300/checkpoint | 771fc5c5 | +18/−5 | Trocar bandeira −92% na Tudo Caro, −57% na cima1, −25%/−17% na FB20/100 | Manter |
| v300/piche | 4db35720 | +27/−2 | Consulta isolada −75%/−73%. Passo em lotes curtos −4,8%/−7,9%, em longos **+7,5%**/−1,3%. Criar mundo +52%/+19% na série longa | Repetir em máquina quieta |
| v300/contornos | bd8f59d7 | +19/−4 | Desenho 2D −13%/−8%. Forçando raster −5,6%/−1,8%, e −1% com três poças | Ganho pequeno, guardar |

FB20 e FB100 têm 20 e 100 peças **de cada tipo**. A segunda excede o limite do editor. Surge sob carga (load1 de 6,74 a 32,21 nas séries), números de dimensionamento. Medianas, load1 e contagem de blocos em [resumo.csv](dados/resumo.csv).

## Mesmas ações nas duas versões puras

| Mediana em ms | cima1 v2.97 → v3.0 | Tudo Caro v2.97 → v3.0 |
|---|---:|---:|
| Abrir a pista | 47,7 → 51,1 | 227 → 266 |
| Arrastar uma peça | 2,21 → 1,89 | 59,4 → 64,9 |
| Zoom 3D por quadro | 22,3 → 25,1 | 58,1 → 42,1 |
| Testar 2D | 96,5 → 49,9 | 4.912 → 1.771 |
| Testar 3D | 778 → 643 | 10.570 → 6.458 |
| Recomeçar 2D | 66,2 → 32,0 | 5.091 → 1.518 |
| Gerar código com nomes definidos | 8,43 → 7,50 | 149 → 169 |
| Passo em Node, 1.000 bolinhas | 3,15 → 2,92 | 4,65 → 4,63 |
| Checkpoint, 500 pedidos | 8,36 → 32,08 | 457 → 1.217 |

O descarte de segmentos distantes em `pertoDoContorno` encurtou a criação do mundo na Tudo Caro de 3.687 para 1.305 ms. Na segunda série com sondas, abrir oscilou de 313 para 309 ms e codificar de 188 para 192. A piora no arrasto se repetiu menor (+3%). Nove movimentos com preparo passaram de 709 para 762 ms, dos quais a remontagem rápida passou de 318 para 353 ms. A carga impede atribuir esses desvios pequenos a uma alteração específica.

Com 1.000 bolinhas em 2D, pedir 8× entregou **2,80× → 2,82×** na cima1 e **2,63× → 2,49×** na FB100, da v3.0 pura para os 24 PRs. A 1× ambas acompanharam. O teto de 25 ms de física por quadro limita a aceleração. A conferência que libera o código ficou abaixo de 0,2% do tempo a 8×.

## Conferência

Por protótipo, 64/64 resumos da v3.0, 13/13 casos por Object.is e 4/4 erros plantados detectados. Também conferimos 27.642 lugares em 57 pontos e duas corridas de 1.000 bolinhas nas pistas novas. As imagens bateram em 120 quadros por software e 120 na RTX, incluindo as variantes da própria v3.0. [Perfil, limites e reprodução](metodo.md).

## Defeito confirmado na v3.0 pura

Com 197 peças avulsas, acrescente Botão e sua Porta, nessa ordem. Selecione ambos e duplique. O editor termina com **201 peças**, acima do limite de 200. Colar conta a Porta selecionada como se fosse caber depois, aceita o Botão e interrompe a cópia. A função `arrumarBotoes` cria a Porta que falta. [Reprodução](dados/dupla.jsonl). Sem correção no produto.
