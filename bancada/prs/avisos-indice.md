# Avisos de choque do editor mais rápidos em pista com muitos canhões

PR novo sobre a v2.9 (`a174470`). Branch do fork `pr/avisos-indice` = `3764bc8` (`v29/avisos-indice-2`). Só `editor.js`, +42/−1. Combina limpo com a v2.9 e com todos os PRs abertos.

## Texto do PR (literal)

**Título:** Avisos de choque do editor mais rápidos em pista com muitos canhões

```markdown
Quando a pista tem vários canhões cujos voos se cruzam, o editor recalcula os avisos de choque testando cada ponto contra todos os pisos. Com muitos canhões e muitos pisos isso pesa no arrasto.

Agora, a partir de 4 canhões e 48 pisos, ele monta uma grade dos pisos e, pra cada ponto, só testa os pisos da célula dele, com o mesmo `dentroDoPoligono` de antes. Pista menor que isso continua no caminho antigo, porque ali a grade não compensa.

No arrasto, o quadro que recalcula os avisos ficou 46–53% mais rápido com 16 canhões e 89–90% com 198 (CPU 4× mais lenta, com e sem placa de vídeo). Com 2 canhões não muda nada.

Os avisos saíram idênticos aos da v2.9 (mesma ordem, mesmos pontos e contornos) em 60 casos, incluindo bordas de célula e polígonos que atravessam várias células; os quadros do editor no arrasto bateram com a v2.9, com e sem placa de vídeo, em DPR 1 e 2; e a física não muda (44 casos de teste iguais).
```

## Provas

- F92 (`aud/f92-avisos-indice`, `aud/rtx-f92` d3f2e6d), revisão A8 (Astra) e F94 (`aud/f94` 5093620): física 44/44; avisos 60/60; arrasto 256/256 na RTX e 0/128 em software; seis cortes 2.976/2.976; guarda 4/48 confirmada em 120 casos.
- Ganho em janela: `aud/rtx-f92:bancada/f92-avisos-indice/rtx/janela/tabela.md`.
