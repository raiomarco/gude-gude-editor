# Avisos de choque do editor mais rápidos em pista com muitos canhões

PR novo sobre a v2.95 (`b340a53`). Branch do fork `pr/avisos-indice` = `2964053` (`v295/avisos-indice`). Só `editor.js`, +42/−1. Combina limpo com a v2.95 e com os portes de todos os PRs abertos. (Antes: sobre a v2.9, `3764bc8`.)

## Texto do PR (literal)

**Título:** Avisos de choque do editor mais rápidos em pista com muitos canhões

```markdown
Quando a pista tem vários canhões cujos voos se cruzam, o editor recalcula os avisos de choque testando cada ponto contra todos os pisos. Com muitos canhões e muitos pisos isso pesa no arrasto.

Agora, a partir de 4 canhões e 48 pisos, ele monta uma grade dos pisos e, pra cada ponto, só testa os pisos da célula dele, com o mesmo `dentroDoPoligono` de antes. Pista menor que isso continua no caminho antigo, porque ali a grade não compensa.

No arrasto, o quadro que recalcula os avisos ficou 31% mais rápido com 16 canhões e 91% com 198 (CPU 4× mais lenta). Com 2 canhões não muda nada.

Os avisos saíram idênticos aos da v2.95 (mesma ordem, mesmos pontos e contornos) em 76 casos, incluindo bordas de célula, polígonos que atravessam várias células e pistas com o bumper e o portal novos; os quadros do editor bateram com a v2.95, com e sem placa de vídeo, em DPR 1 e 2; e a física não muda (44 casos de teste e os novos da 2.95 iguais).
```

## Provas

- F92 (`aud/f92-avisos-indice`, `aud/rtx-f92` d3f2e6d), revisão A8 (Astra) e F94 (`aud/f94` 5093620): física 44/44; avisos 60/60; arrasto 256/256 na RTX e 0/128 em software; seis cortes 2.976/2.976; guarda 4/48 confirmada em 120 casos.
- Ganho em janela: `aud/rtx-f92:bancada/f92-avisos-indice/rtx/janela/tabela.md`.

## v2.95 (12/12/2026)

Porte `v295/avisos-indice` 2964053 (R6b-2, `aud/r6b2` 8f2ebea): física 44/44 + 6/6, avisos 76/76, R5 e seis cortes iguais; arrasto −31,4% (16 canhões, A/A 7,5%) e −91,0% (198, A/A 14,7%).
