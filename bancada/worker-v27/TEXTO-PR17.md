Atualizei o Worker do Testar pra v2.7. A versão anterior mudava alguns quadros porque o desenho às vezes pegava o estado de um passo anterior. Agora o Worker adianta até oito passos e o desenho espera o passo que o relógio pediu. Continua opcional com `?worker=1`.

Em software, deu **2.112 de 2.112 quadros iguais**, com o Worker ligado e desligado, em DPR 1 e 2. Testei a Cima1 e a Maratona com 200 e 1.000 bolinhas, em simples e 3D, com e sem queda, Recomeçar e Voltar. A conferência da física bateu em **43 de 43 casos**.

Na Maratona com 1.000 bolinhas, com janela e CPU 4×, o ganho mediano em cinco pares foi de **1,65 FPS no 3D** e **4,28 a 6,13 FPS no simples**, em duas séries. Na RTX, os primeiros **396 quadros** bateram. A matriz completa e a medição de tempo nesse perfil ainda estão pendentes.
