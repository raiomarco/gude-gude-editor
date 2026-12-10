# F92 · Arrasto no editor com RGBA idêntico ao da base

A fita usa Shift e arrasta um canhão que participa de um aviso de choque no editor. Em 256 quadros dos dois pares, em DPR 1 e 2 a 2 e 9 ms, a candidata reproduziu o RGBA da base. A prova também conferiu a câmera efetiva, a matriz do Canvas, as coordenadas da peça, os recálculos, os avisos e a contagem de avisos desenhados. Os 256 quadros do A/A coincidiram.

As imagens mostram o quarto movimento de um arrasto na pista de 16 canhões, a 9 ms, recortado ao Canvas do editor. Cada PNG da candidata e da base decodifica para o mesmo hash RGBA registrado no JSONL. [Hashes dos PNGs](evidencias/png.jsonl)

| Versão | DPR | Base | Candidata |
| --- | ---: | --- | --- |
| v2.9 | 1 | [PNG](imagens/ab-dpr1-base.png) | [PNG](imagens/ab-dpr1-candidata.png) |
| v2.9 | 2 | [PNG](imagens/ab-dpr2-base.png) | [PNG](imagens/ab-dpr2-candidata.png) |
| Otimizada | 1 | [PNG](imagens/cd-dpr1-base.png) | [PNG](imagens/cd-dpr1-candidata.png) |
| Otimizada | 2 | [PNG](imagens/cd-dpr2-base.png) | [PNG](imagens/cd-dpr2-candidata.png) |

- [Tabela por versão, pista, DPR e custo](tabela.md)
- [Quadros e câmera do editor](evidencias/f92-editor-pixels-a.jsonl.gz)
