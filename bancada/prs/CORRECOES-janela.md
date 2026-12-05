# Correções dos números medidos com janela

## PR 3 · queda-sombra

```markdown
Refiz o teste com janela no surge (RTX 4090 Laptop). Deu empate prático nas duas vistas. Na Maratona com 1.000 bolinhas em 3D, o p95 do desenho ficou em 61,0 → 59,4 ms com a pista toda e 15,0 → 10,9 ms seguindo a frente. Teve par que ganhou e par que perdeu nas duas vistas. A diferença grande que eu tinha medido veio do headless, que compunha o Canvas 2D em software.
```

## PR 12 · queda-rampa

```markdown
Refiz com janela no surge (RTX 4090 Laptop). Na Maratona com 1.000 bolinhas em 3D, o p95 do desenho caiu nos três pares com a pista toda, com mediana de 61,0 → 43,9 ms. Seguindo a frente, ficou em 15,0 → 14,6 ms, empate na prática. O headless compunha o Canvas 2D em software e inflava os tempos.
```

## PR 13 · desenho-cache

```markdown
Refiz o teste com janela no surge (RTX 4090 Laptop). Na Maratona, com o zoom sozinho, o p95 do desenho caiu de 20,0 pra 11,1 ms. No ensaio que também lê texturas e pixels da miniatura, o quadro do zoom piorou de 10,66 → 15,62 ms. O preparo ficou mais rápido nas duas pistas. A miniatura melhorou na Maratona (46,72 → 2,26 ms) e piorou na Cima1 (1,92 → 17,43 ms). O headless compunha o Canvas 2D em software e dava outro resultado.
```

## PR 17 · worker-testar

```markdown
Refiz pelo Testar com janela no surge (RTX 4090 Laptop), na Maratona com 1.000 bolinhas e DPR 1. Com o Worker, o 3D passou de 29,2 pra 39,8 FPS em relação à v2.7. No simples, ficou na prática nos mesmos 60 FPS. O p95 na thread principal caiu de 47,2 pra 26,8 ms no 3D e de 16,9 pra 2,2 ms no simples. O headless compunha o Canvas 2D em software e dava um ganho maior de FPS.
```
