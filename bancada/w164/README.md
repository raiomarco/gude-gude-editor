# W164 · teto do desenho 3D

Protocolo anterior à primeira medida. Base d0b95eca, Maratona cima4, Testar em 3D, pista toda, 1280 × 720 CSS. Para 200, 1.000 e 5.000, DPR 1 e 2, CPU 1×. Também 1.000 DPR 1 CPU 4× via CDP. Chrome headless shell, ANGLE Metal e Canvas 2D acelerado conferidos em cada tomada. Um Chrome novo por vez. Seis rodadas por célula, alternando V T V2 A e A V2 T V. V2 repete V. A espera ocupada de 5 ms em A fica dentro da cronometragem do desenho.

## Regra

Após 3 s desde Largar, medir 5 s. Por tomada, mediana e P95 (posto superior) do intervalo de início a início de callback real, e mediana do tempo JS de desenharQuadro (inclui submissão, sem esperar a GPU). Por métrica e célula, ruído R = mediana de |V − V2| nos seis pares. Ganho somente se a mediana das diferenças pareadas V − T superar R e pelo menos 5 das 6 diferenças superarem R. Mesmo critério com A − V para atraso. Sem seis rodadas completas, só descrição. A métrica principal é o intervalo mediano em 1.000. Com ambos perto de 16,7 ms, informar a saturação a 60 Hz mesmo que haja diferenças pequenas. JS não se soma ao intervalo. Não extrapolar o teto para ganho real de WebGL.

## Intervenção

Somente respostas HTTP locais em memória. Em T ignorar as quedas, chegadas, mortes, entrada no funil e as pinturas em voo e dentro do canhão. Pular a preparação específica das vivas no chão, suas sombras de contato, atlas, skins e luz. Manter a coleta dos voos para o disparo do canhão, efeitos de choque, ordem e todas as peças, inclusive pinos, canhões e portais. Não usar d.pular, pois pula.size muda o cache da plataforma. Em 5.000 repetir a porta do spike bolinhas-webgl-2, ampliando limite de teste e capacidade de montarPista para criarSimulacao. Em 200 e 1.000 a largada continua com capacidade 1.000.

Semente 123456789, largar antes do primeiro passo. Manter o acumulador, limite de passos e relógio reais. Comparar estado de todas as bolinhas após o mesmo número de passos, completando fora da janela se necessário. CPU alheia acima de 25% invalida a tomada, repetir na mesma posição. Parar com jogo ou tela cheia. Trava de aud/m162 e sondas adaptadas de aud/janela-2412-dados (F143b).
