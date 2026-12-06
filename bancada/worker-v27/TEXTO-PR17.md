Atualizei o Worker do Testar pra v2.7. A versão anterior mudava alguns quadros porque o desenho às vezes pegava o estado de um passo anterior. Agora o Worker adianta até oito passos e o desenho espera o passo que o relógio pediu. Continua opcional com `?worker=1`.

Com a mesma cadência, deu **2.112 de 2.112 quadros iguais em software e 2.112 de 2.112 na RTX**, com o Worker ligado e desligado, em DPR 1 e 2. Testei a Cima1 e a Maratona com 200 e 1.000 bolinhas, em simples e 3D, com e sem queda, Recomeçar e Voltar. A conferência da física bateu em **43 de 43 casos**.

Medi a Maratona com 1.000 bolinhas em janela, com cinco pares por cenário:

- **Software, CPU 4×** — ganho mediano de **1,65 FPS no 3D** e de **4,28 a 6,13 FPS no simples**, nas duas séries do simples.
- **RTX no surge, 3D** — **48,39 → 47,96 FPS** no DPR 1 e **44,69 → 47,46 FPS** no DPR 2. As diferenças medianas dos pares ficaram dentro da variação que apareceu medindo a própria v2.7 duas vezes.
