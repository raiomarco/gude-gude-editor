Atualizei o Worker do Testar pra v2.7. Ele adianta até oito passos, e o desenho espera pelo passo que o relógio pediu. Dá pra ligar com `?worker=1`. O padrão continua sendo a física na página.

A primeira atualização pra v2.7 ainda mudava 288 pixels por um nível de cor num quadro da Tudo Caro em 3D, com cortes e DPR 2 na RTX. A espera do Worker mudava a composição entre quadros mesmo com os mesmos comandos de desenho. Agora o 3D com Worker limpa o canvas antes do fundo no passo zero e, nas cenas com queda, depois da primeira espera durante a corrida.

Na Cima1 e na Maratona, deu **2.112 de 2.112 quadros iguais em software e 2.112 de 2.112 na RTX**, com o Worker ligado e desligado, em DPR 1 e 2. Na Tudo Caro com câmera seguindo e cortes, deu **900 de 900 quadros iguais na RTX e 900 de 900 em software**, por modo do Worker, em cinco tamanhos e nos dois DPRs. A conferência da física bateu em **43 de 43 casos**.

Medi a Maratona com 1.000 bolinhas, com janela, renderizador 4× mais lento e canvas em software. O ritmo é quanto a corrida acompanha o tempo real.

| Modo | FPS v2.7 → Worker | Ganho pareado | Ritmo v2.7 → Worker |
|---|---:|---:|---:|
| Simples | 12,18 → 22,81 | +87,4% | 37,0% → 98,8% |
| 3D | 4,87 → 7,99 | +60,2% | 14,3% → 53,3% |

Nos dois modos, os cinco pares superaram a maior variação medida entre tomadas da própria v2.7.
