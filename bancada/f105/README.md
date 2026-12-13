# F105 · Reentrada do Testar

Base v2.95 `b340a53`. A primeira candidata, `v295/testar-corridas` em `7e6eb1d`, isola o cancelamento do quadro, a invalidação das aberturas, a carga do Rapier, o prazo do aviso 3D e a câmera de `71a4b5f`. O desenho é descartado na abertura seguinte, como na base. Nenhuma mudança nos módulos de física ou desenho.

A medição usa a F103 (`407a9d0`), que estende a F101 (`2f9bef6`). Cada par de 30 ciclos por lado começa após reserva exclusiva com carga de um minuto abaixo de 10. A ordem é AB, BA, AB por pista. Para cada lado, toma-se a mediana dos ciclos 2 a 30. A/A é a amplitude das três medianas da base. O ganho de memória é medido no ciclo 30 após coleta forçada por CDP. PSS devolvido é a diferença entre o Testar aberto e o editor depois de Voltar, somando os processos do Chromium.

A bissecção é uma série separada, instrumentada, com marcas do Chrome e amostragem do renderer identificado por uma marca da própria página. A matriz usa o Worker de bancada `6ff4580` apenas no braço de compatibilidade. A entrega não inclui Worker.
