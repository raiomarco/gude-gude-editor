# Pula o desenho dos canhões fora da tela no 3D

Rascunho local `fb3eb13`, em cima da v2.7.

No Testar 3D, o canhão fora do recorte ainda passava pelo pintor inteiro. A marca de pouso separava os pisos e o corpo montava as fatias, cores e gradientes antes de o pincel descartar a pintura. Pulei o corpo, o clarão e a marca quando o recorte atual já deixava a peça de fora.

Um tiro ainda pode aparecer com o canhão fora da tela. As bolinhas em voo continuam na ordem original e usam o mesmo deslocamento de tremor antes de restaurar o contexto do canvas.

## Medição em janela

v2.7 (`0741412`) → patch isolado. Medianas de três pares intercalados, 30 quadros por tomada após 12 de aquecimento. Valores em ms, exceto a última coluna.

| Tudo Caro, 1.000 bolinhas | P95 da principal | P95 do intervalo entre quadros | Intervalos acima de 20 ms |
| --- | ---: | ---: | ---: |
| Arrasto, DPR 1, sem queda | 22,9 → 8,2 | 33,4 → 16,8 | 13,3% → 0,0% |
| Perto, DPR 2, sem queda | 24,3 → 11,8 | 33,3 → 16,7 | 13,3% → 0,0% |
| Perto, DPR 2, com queda | 30,5 → 13,2 | 33,3 → 16,8 | 16,7% → 0,0% |

O p95 da principal caiu pelo menos 1 ms nos três pares em 21 dos 32 casos perto ou em arrasto. Com a pista toda, houve ganho consistente em um dos 16 casos. A medição foi em 05/12/2026 no surge, com Chromium, RTX 4090 Laptop via ANGLE/Vulkan e janela X11 (Xvfb).

## Provas e reprodução

Os 2.080 quadros em DPR 1 e 2 bateram pixel a pixel com a v2.7. A prova inclui pista toda, câmera perto, arrasto, tremor e queda, passagem pelas quatro bordas do canvas e 384 quadros com bolinhas disparadas em voo. Os 43 casos do conferidor de física bateram, incluindo 16 com queda.

As tomadas, os perfis e os comandos estão na [bancada F29](../janela/f29/README.md). Use `bancada/janela/f29/rodar.sh` para a medição em janela e a leitura dos pixels, `resumir.py` para conferir os resultados e `fisica.sh` para executar o conferidor.

Os trechos do patch mesclam limpo com `pr/desenho-cache` e com os demais PRs listados na prova da v2.7.
