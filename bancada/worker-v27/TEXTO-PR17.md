Atualizei o Worker do Testar pra v2.7. Antes, o desenho às vezes pegava o estado de um passo anterior. Agora o Worker adianta até oito passos, e o desenho espera pelo passo que o relógio pediu. Dá pra ligar com `?worker=1`. O padrão continua sendo a física na página.

A primeira revisão que preparei pra v2.7 ainda mudava 288 pixels em até um nível por canal num quadro da Tudo Caro em 3D, com cortes e DPR 2 na RTX. A espera do Worker mudava a composição entre quadros mesmo com os mesmos comandos de desenho. Agora o 3D com Worker limpa o canvas antes do fundo no passo zero e, nas cenas com queda, depois da primeira espera durante a corrida.

Na Cima1 e na Maratona, deu **2.112 de 2.112 quadros iguais em software e 2.112 de 2.112 na RTX**, com o Worker ligado e desligado, em DPR 1 e 2. Na Tudo Caro com câmera seguindo e cortes, deu **900 de 900 quadros iguais na RTX e 900 de 900 em software**, por modo do Worker, em cinco tamanhos e nos dois DPRs. A conferência da física bateu em **43 de 43 casos**.

Medi a Maratona com 1.000 bolinhas, com janela, renderizador 4× mais lento e canvas em software. O ritmo é quanto a corrida acompanha o tempo real.

| Modo | FPS v2.7 → Worker | Ganho pareado | Ritmo v2.7 → Worker |
|---|---:|---:|---:|
| Simples | 8,61 → 11,76 | +40,6% | 15,3% → 74,2% |
| 3D | 2,45 → 3,91 | +65,8% | 4,6% → 26,1% |

O ganho superou a maior variação entre tomadas da própria v2.7 nos cinco pares do Simples e em quatro dos cinco do 3D. A medição do 3D junta os pares completos de duas séries. A v2.7 pausou por lentidão sob carga alta nas duas.
