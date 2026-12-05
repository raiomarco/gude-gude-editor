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
Refiz o teste com janela no surge (RTX 4090 Laptop) após a correção em `0ec5ed5`. As texturas do 3D mantêm a aceleração quando o teste lê seus pixels. Miniaturas pequenas, como a Cima1, voltaram a ser desenhadas direto.

Na Maratona, em três pares intercalados, o p95 do desenho com o zoom sozinho caiu de 33,1 pra 27,3 ms. Com as leituras junto, a média do quadro caiu de 15,92 pra 12,05 ms, e a miniatura, de 69,51 pra 2,09 ms. Na Cima1, o zoom com leituras foi de 16,08 → 8,32 ms e a miniatura ficou na faixa de 3 ms (3,21 → 3,18 ms). O preparo melhorou nas duas pistas. Na primeira abertura de um cartão da Maratona, guardar a cópia custou cerca de 1 ms no trecho síncrono (15,835 → 16,840 ms), com o p95 do intervalo entre quadros na faixa de 33 ms. As imagens bateram pixel a pixel com a v2.7.
```

## PR 17 · worker-testar

```markdown
Refiz pelo Testar com janela no surge (RTX 4090 Laptop), na Maratona com 1.000 bolinhas e DPR 1. Com o Worker, o 3D passou de 29,2 pra 39,8 FPS em relação à v2.7. No simples, ficou na prática nos mesmos 60 FPS. O p95 na thread principal caiu de 47,2 pra 26,8 ms no 3D e de 16,9 pra 2,2 ms no simples. O headless compunha o Canvas 2D em software e dava um ganho maior de FPS.
```
