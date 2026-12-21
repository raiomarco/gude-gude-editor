# F132 recorte espacial 2D

Estado: pixel idêntico nas 6 séries. O ganho de desenho não passa o critério. Sem push.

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
| RTX 4090 | 2 | não | 52 | 0 |
| software | 1 | sim | 52 | 0 |
| RTX 4090 | 1 | sim | 52 | 0 |

A v2.97 não tem Worker: `?worker=1` não liga motor. As séries com Worker rodaram mesmo assim.

`apocalipse-medio-dpr1-w1-rtx` divergiu da primeira tomada da base nos quadros 10–119. Uma tomada extra da base reproduziu os hashes da candidata. Exclusivos: 0.

Pistas: Cima1, Cima4, Tudo Caro, 198 canhões, cruz, apocalipse, botão e porta, bumper e caixa, funil, portal, peças v25, diagonal-200, diagonal-602. Vistas: perto, médio, toda, seguir.

## Ganho do desenho, sem vsync

`performance.now()` real em volta de `desenharSimples`. 7 trios A/B/A′ intercalados, 60 quadros, DPR 1. p50 em ms. Ruído = |A − A′|. load1 entre 11 e 28.

Critério: ganho acima do ruído nas grandes; nenhuma piora acima do ruído nas pequenas e na vista toda. **Não passou.**

### Software

| pista | vista | A | B | A′ | ruído | ganho | load1 |
|---|---|---|---|---|---|---|---|
| Cima4 | perto | 0,80 | 0,90 | 0,50 | 0,30 | -0,10 | 26,6 |
| Cima4 | médio | 0,50 | 0,60 | 0,50 | 0 | -0,10 | 21,0 |
| Cima4 | toda | 0,40 | 0,50 | 0,40 | 0 | -0,10 | 17,7 |
| Cima4 | seguir | 0,70 | 1,90 | 0,90 | 0,20 | -1,20 | 28,3 |
| Tudo Caro | perto | 1,00 | 1,30 | 1,00 | 0 | -0,30 | 23,6 |
| Tudo Caro | médio | 0,60 | 0,80 | 0,60 | 0 | -0,20 | 17,1 |
| Tudo Caro | toda | 0,90 | 1,00 | 0,90 | 0 | -0,10 | 17,4 |
| Tudo Caro | seguir | 0,60 | 1,40 | 0,60 | 0 | -0,80 | 17,1 |
| diagonal-602 | perto | 0,20 | 0,30 | 0,20 | 0 | -0,10 | 17,0 |
| diagonal-602 | médio | 0,10 | 0,10 | 0,10 | 0 | 0 | 18,6 |
| diagonal-602 | toda | 0,30 | 0,30 | 0,20 | 0,10 | 0 | 20,2 |
| diagonal-602 | seguir | 0,10 | 0,20 | 0,20 | 0,10 | -0,10 | 24,6 |
| Cima1 | perto | 0,20 | 0,30 | 0,30 | 0,10 | -0,10 | 24,6 |
| Cima1 | médio | 0,20 | 0,20 | 0,20 | 0 | 0 | 23,5 |
| Cima1 | toda | 0,20 | 0,20 | 0,20 | 0 | 0 | 22,7 |
| Cima1 | seguir | 0,20 | 0,20 | 0,20 | 0 | 0 | 22,3 |
| bumper | perto | 0,20 | 0,20 | 0,10 | 0,10 | 0 | 21,7 |
| bumper | médio | 0,10 | 0,20 | 0,10 | 0 | -0,10 | 21,7 |
| bumper | toda | 0,10 | 0,20 | 0,10 | 0 | -0,10 | 21,7 |
| bumper | seguir | 0,10 | 0,20 | 0,10 | 0 | -0,10 | 21,3 |
| apocalipse | perto | 0,20 | 0,20 | 0,20 | 0 | 0 | 21,3 |
| apocalipse | médio | 0,20 | 0,20 | 0,20 | 0 | 0 | 19,9 |
| apocalipse | toda | 0,20 | 0,30 | 0,20 | 0 | -0,10 | 19,0 |
| apocalipse | seguir | 0,20 | 0,40 | 0,30 | 0,10 | -0,20 | 18,8 |

### RTX

| pista | vista | A | B | A′ | ruído | ganho | load1 |
|---|---|---|---|---|---|---|---|
| Cima4 | perto | 0,80 | 0,70 | 0,70 | 0,10 | 0,10 | 19,6 |
| Cima4 | médio | 0,80 | 0,80 | 0,80 | 0 | 0 | 20,8 |
| Cima4 | toda | 0,60 | 0,60 | 0,60 | 0 | 0 | 18,2 |
| Cima4 | seguir | 0,50 | 0,80 | 0,40 | 0,10 | -0,30 | 17,0 |
| Tudo Caro | perto | 0,70 | 0,60 | 0,60 | 0,10 | 0,10 | 14,2 |
| Tudo Caro | médio | 0,80 | 0,90 | 0,80 | 0 | -0,10 | 12,4 |
| Tudo Caro | toda | 1,10 | 1,10 | 1,00 | 0,10 | 0 | 12,1 |
| Tudo Caro | seguir | 1,20 | 1,90 | 1,00 | 0,20 | -0,70 | 11,3 |
| diagonal-602 | perto | 0,10 | 0,10 | 0,10 | 0 | 0 | 13,7 |
| diagonal-602 | médio | 0,20 | 0,20 | 0,20 | 0 | 0 | 19,5 |
| diagonal-602 | toda | 0,20 | 0,30 | 0,20 | 0 | -0,10 | 17,2 |
| diagonal-602 | seguir | 0,20 | 0,20 | 0,20 | 0 | 0 | 19,1 |
| Cima1 | perto | 0,20 | 0,20 | 0,20 | 0 | 0 | 18,8 |
| Cima1 | médio | 0,30 | 0,20 | 0,20 | 0,10 | 0,10 | 18,8 |
| Cima1 | toda | 0,20 | 0,20 | 0,20 | 0 | 0 | 18,5 |
| Cima1 | seguir | 0,20 | 0,30 | 0,20 | 0 | -0,10 | 18,5 |
| bumper | perto | 0,20 | 0,30 | 0,20 | 0 | -0,10 | 18,3 |
| bumper | médio | 0,30 | 0,30 | 0,20 | 0,10 | 0 | 18,1 |
| bumper | toda | 0,40 | 0,40 | 0,40 | 0 | 0 | 18,6 |
| bumper | seguir | 0,30 | 0,40 | 0,30 | 0 | -0,10 | 18,6 |
| apocalipse | perto | 0,30 | 0,40 | 0,30 | 0 | -0,10 | 19,1 |
| apocalipse | médio | 0,30 | 0,50 | 0,40 | 0,10 | -0,20 | 19,5 |
| apocalipse | toda | 0,40 | 0,40 | 0,40 | 0 | 0 | 19,5 |
| apocalipse | seguir | 0,30 | 0,50 | 0,30 | 0 | -0,20 | 19,2 |

Nas grandes, o único ganho acima do ruído foi RTX Cima4 perto: 0,10 ms, igual ao ruído A/A. Seguir piora 0,3–1,2 ms. Hipótese: remontar o Path2D visível a cada quadro custa mais do que pintar o caminho completo já em cache.

## Mesclas

13 PRs `origin/pr/*` mesclam limpo com `b753ae86`. Tabela em `dados/mesclas.tsv`.

## Hipótese da margem

O Skia muda o antialias da borda quando o Path2D omite trechos distantes. Margem curta corta esses trechos. Margem longa os mantém e o hash volta ao da v2.97.
