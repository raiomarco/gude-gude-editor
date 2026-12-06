Atualizei o Worker do Testar pra v2.7. A versão anterior mudava alguns quadros porque o desenho às vezes pegava o estado de um passo anterior. Agora o Worker adianta até oito passos e o desenho espera o passo que o relógio pediu. Continua opcional com `?worker=1`; sem isso, o Testar fica igual ao da v2.7.

Com a mesma cadência, deu **2.112 de 2.112 quadros iguais em software e 2.112 de 2.112 na RTX**, com o Worker ligado e desligado, em DPR 1 e 2. Testei a Cima1 e a Maratona com 200 e 1.000 bolinhas, em simples e 3D, com e sem queda, Recomeçar e Voltar. A conferência da física bateu em **43 de 43 casos**.

Medi a Maratona com 1.000 bolinhas em janela, cinco pares por cenário. O «ritmo» é quanto a corrida acompanha o tempo real:

| Máquina | Modo | FPS v2.7 → Worker | Ritmo v2.7 → Worker |
|---|---|---:|---:|
| PC fraco simulado (CPU 4×, sem placa de vídeo) | simples | 9,6 → 14,1 | 18% → 84% |
| PC fraco simulado (CPU 4×, sem placa de vídeo) | 3D | 3,1 → 4,8 | 6% → 32% |
| PC forte (RTX), DPR 1 | 3D | 48,4 → 48,0 | 99% → 94% |
| PC forte (RTX), DPR 2 | 3D | 44,7 → 47,5 | 99% → 94% |

No PC fraco ajuda bastante: no simples a corrida passa a andar quase em tempo real. No PC forte o FPS fica igual (diferença dentro da variação da medição), e o ritmo cai uns 5% com o Worker ligado. Por isso deixei opcional.
