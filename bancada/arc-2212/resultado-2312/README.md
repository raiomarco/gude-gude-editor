# Janela de 23/12/2026, 02h00 às 04h54

Saídas das análises, geradas do dado bruto. Resumo do PR 33:

- Principal (média dos 4 quadros da curta, tudo-caro, 16 rodadas): 500eea6 +5,86% (+1,73 ms), contra 13/16, permutação p = 0,0225. |Ruído| A/A mediano de 6,91%.
- A diferença vem do portão dos encontros, não do `imaPara`. Nos 4 quadros ele estava aberto em 13/16 tomadas da 500eea6 e em 12/48 da v2.97 (Fisher p = 0,0002). Com o portão forçado aberto nos dois lados, a 500eea6 não é mais lenta (-2,81%, 4/10 contra).
- Onde a v2.97 fecha: em 25/48 tomadas, numa montagem entre os 2 quadros de aquecimento e os 4 medidos, logo depois das 25 chamadas isoladas de `imaPara` do protocolo, com um pico de 8,1 a 15,1 ms (o normal é ~3 ms). Na 500eea6, 1/16.
- Que o pico seja coleta de lixo gerado pelo `imaPara` antigo é hipótese, não foi medido.
- Nos 120 quadros aquecidos não há diferença (-0,56%, 6/16 contra).
