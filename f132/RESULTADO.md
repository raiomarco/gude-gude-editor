# F132 recorte espacial 2D

Estado: identidade de pixel nas séries concluídas. Faltam RTX DPR 2 e Worker. Sem push.

Candidata: `v297/recorte-2d` `b753ae86ca239a51e1485bcc55f6a2f1a146f5f1` sobre `d0b95ec`.
Auditoria: esta pasta. Física: `git diff d0b95ec -- fisica.js` vazio.

## Variante que zerou o pixel

Margem 512 px reprovou. Margem 2048 zerou Cima4 perto, mas Cima4 seguir e as diagonais ainda divergiam.

A candidata atual usa margem 6144 px. Se o lado maior da caixa da pista passa de 100000 px, a margem sobe para 90000 px. O recorte só entra quando a área da vista com margem fica abaixo de 25% da pista.

Smoke de 8 quadros, semente 123456789, 0 px:

- Cima4 seguir, software e RTX, DPR 1 e 2
- diagonal-200 e diagonal-602, software DPR 1 e 2
- Tudo Caro seguir, software DPR 1
- Cima1 toda e bumper, software DPR 1

## Provas de 120 quadros

156 séries, 156 iguais, 0 falhas. Câmera e estado iguais. Hash da candidata igual ao da base.

| perfil | DPR | Worker | séries | falhas |
|---|---|---|---|---|
| software | 1 | não | 52 | 0 |
| software | 2 | não | 52 | 0 |
| RTX 4090 | 1 | não | 52 | 0 |
| RTX 4090 | 2 | não | 0 | não rodou |
| software | 1 | sim | 0 | não rodou |
| RTX 4090 | 1 | sim | 0 | não rodou |

Pistas: Cima1, Cima4, Tudo Caro, 198 canhões, cruz, apocalipse, botão e porta, bumper e caixa, funil, portal, peças v25, diagonal-200, diagonal-602. Vistas: perto, médio, toda, seguir.

## Ganho A/B/A′ p50, DPR 1, 120 quadros

O relógio de quadro satura perto de 16,7 ms. Ganho abaixo de 1 ms fica no ruído.

### Software

| pista | vista | A p50 | B p50 | A′ p50 | ganho % |
|---|---|---|---|---|---|
| Cima4 | perto | 19,7 | 16,5 | 16,7 | 16,2 |
| Cima4 | médio | 21,2 | 16,9 | 16,9 | 20,3 |
| Cima4 | toda | 16,6 | 16,7 | 16,7 | -0,6 |
| Cima4 | seguir | 16,8 | 16,7 | 17,3 | 0,6 |
| Tudo Caro | perto | 30,7 | 17,0 | 25,9 | 44,6 |
| Tudo Caro | toda | 16,8 | 16,7 | 17,2 | 0,6 |
| 198 canhões | perto | 17,6 | 16,8 | 17,3 | 4,5 |
| 198 canhões | toda | 16,7 | 16,7 | 17,3 | 0 |
| Cima1 | perto | 16,8 | 16,6 | 16,8 | 1,2 |
| Cima1 | toda | 16,7 | 16,7 | 16,7 | 0 |
| bumper | perto | 16,7 | 16,7 | 16,6 | 0 |
| bumper | toda | 16,7 | 16,6 | 16,7 | 0,6 |
| apocalipse | perto | 16,6 | 16,7 | 16,8 | -0,6 |
| apocalipse | toda | 16,6 | 16,6 | 16,6 | 0 |

Tudo Caro perto: A e A′ divergem 15,6%. A candidata ficou em 17,0 ms, abaixo das duas bases.

Pista pequena: Cima1, bumper e apocalipse ficaram em 16,6–16,7 ms. Sem piora medida.

### RTX

Cima4 e as pistas pequenas ficaram no teto de 16,7 ms. Tudo Caro perto: A 18,9, B 16,8, A′ 16,7. 198 canhões toda: A 23,4, B 20,8, A′ 21,5.

## Mesclas

13 PRs `origin/pr/*` mesclam limpo com `b753ae86`. Tabela em `dados/mesclas.tsv`.

## Hipótese da margem

O Skia muda o antialias da borda quando o Path2D omite trechos distantes. Margem curta corta esses trechos. Margem longa os mantém e o hash volta ao da v2.97.
