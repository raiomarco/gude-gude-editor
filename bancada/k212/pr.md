# Devolve a peça e a janela quando o gesto do celular é interrompido

Três consertos em cima da v3.0, um commit cada.

- Se o toque é cancelado no meio do arrasto, a peça, a alça e o giro voltam ao lugar de antes. O histórico não grava esse movimento.
- A janela do nome passa a caber na tela baixa e a rolar, para o OK continuar alcançável com o teclado aberto.
- Se a aba some no meio do arrasto, o gesto termina, a peça volta e o toque seguinte não vira pinça. Trocar de janela no computador não cancela o arrasto do mouse.

A peça nova puxada da biblioteca também sai se a aba sumir no meio do caminho.

## Como conferir

1. Arraste uma peça e cancele o toque: ela volta, e Desfazer não inventa passo.
2. No celular deitado, abra Gerar código, foque o nome e role até OK.
3. Arraste uma peça, esconda a aba, volte: a peça está no lugar antigo.

## O que não foi testado

Celular de verdade, teclado virtual do Android ou do iPhone, troca real de aplicativo, Safari e desenho com placa de vídeo. A prova foi no Chrome do computador, com toque simulado.
