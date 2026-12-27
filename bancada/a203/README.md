# A203 · Checkpoint e limite de peças na v3.0

**Manter os dois.** A busca de `97b60b99` reduz a espera nas quatro pistas. A reserva de vaga de `3f847b97` impede que a colagem ultrapasse 200. As duas mudanças partem separadamente de `4c7ba5b6`.

Medianas em ms, v3.0 pura → só checkpoint. 500 bolinhas perto do Final, sete blocos A/B/B/A, ganho em todos. Load1 de 8,44 a 9,45 no [Node](dados/node.jsonl) e 4,74 a 8,56 no [Chromium](dados/chromium.jsonl).

| Pista | Lugares v2.97 → v3.0 | Busca | Clique até o quadro, 2D |
|---|---:|---:|---:|
| Maratona inteira | 412 → 500 | 943,16 → 76,34 | 1.844,95 → 1.187,55 (−35,6%) |
| Grande Prêmio | 383 → 500 | 56,74 → 10,98 | 91,00 → 50,20 (−44,8%) |
| Circuito Espacial | 417 → 500 | 36,35 → 12,70 | 56,70 → 38,25 (−32,5%) |
| Tudo Caro | 320 → 500 | 1.211,76 → 97,80 | 1.954,90 → 1.052,85 (−46,1%) |

O protótipo A201 sobre os 24 PRs reduziu a busca na Tudo Caro em 95,7% e a troca de bandeira em 92,2%. Agora são 91,9% e 46,1%. A base e o método mudaram. A201 chamou Recomeçar e o desenho diretamente. Aqui o clique real inclui recriar o mundo da v3.0 pura e esperar o quadro. Mesmo com o filtro, a espera nas duas pistas grandes passou de um segundo.

**Conferência.** [1.428.018 lugares](dados/lugares.jsonl) na mesma ordem por Object.is. Foram 24 pontos sorteados por pista em 37 pistas e variantes, mais bordas e peças, inclusive um polígono sintético de 315 px. Dos 1.059 pontos, 507 tinham coordenada negativa. Quatro quantidades por ponto. [64 referências](dados/referencias.txt) e [13 corridas por Object.is](dados/fisica.txt) com semente 123456789, incluindo queda, Freio, Barreira e checkpoint. Detectamos cinco erros nos lugares, quatro na física e quatro na colagem.

Os 36 quadros de checkpoint em 2D coincidiram tanto em [software](dados/imagem.jsonl) como na [RTX 4090 Laptop](dados/imagem-rtx.jsonl). Sem prova de 3D, celular, outros navegadores, apresentação no monitor ou bateria visual completa de quedas.

[Mesclas e oito conflitos antigos](mesclas.md) · [Reprodução do limite e correção](limite.md) · [Método e comandos](reproduzir.md)
