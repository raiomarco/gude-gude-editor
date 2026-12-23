# F121, taxa: o recorte das sombras muda a imagem ou é a placa?

Escrito em 23/12/2026, 05h40, **antes de medir**. Os resultados entram abaixo, em seção própria.

Candidata `217e8843` (só `desenho.js`, recorte à direita das sombras das pedras) contra a v2.97 `d0b95eca`.

## As 3 tomadas e os 6 hashes

Da tabela de exclusivas da F121 saem sete hashes na RTX. O `cec87a59` (R5 3D, 759 px) já saiu na base em outra série. Sobram seis, em três tomadas:

| cond. | pista e fita | DPR | Worker | tela | índice | hash da candidata | base no acervo |
|---|---|---|---|---|---|---|---|
| A | Tudo Caro, seis cortes (`cortes`, 2 ms) | 2 | sim | 1280 × 720 | 20 | `fea009ef` | 0/305 |
| B | Cima4, corrida e zoom (`f73`, 2 ms) | 1 | sim | 1920 × 1080 | 69 e 72 | `608ffeef`, `d01e8ee7` | 0/305 |
| C | Cima4, porteira (`f73`, 2 ms) | 2 | não | 1920 × 1080 | 1, 2 e 3 | `1d6af7db`, `bcd6f21d`, `2540bd95` | 0/305 |

As 305 tomadas são 5 da série e 300 de controle. Na sonda de repintura, a base também deu 0/3.150 por hash.

O que o acervo já mostra da própria base nessas condições (recontado agora):

- A: 24 de 300 páginas com alguma variante na fita inteira; no índice 20, uma variante em 305 (3.654 px, máximo 3).
- B: 15 de 300 páginas. O índice 69 teve nove variantes da base, cada uma vista uma só vez (até 558 px, máximo 4). O 72 teve três (até 18 px, máximo 1).
- C: 1 de 300 páginas, nos **mesmos três quadros** 1, 2 e 3: 42 mil px, máximo **40**. A candidata teve 55 mil px, máximo 26. Um retalho de mesma altura (linhas 177 a 1445), em coluna vizinha.

## Desenho

- Um navegador novo por trio, na RTX 4090 Laptop deste PC, Chrome 159.0.8154.6, os mesmos roteiros da F121.
- Trio: v2.97 publicada, v2.97 de controle e o alvo, abertas juntas. A posição do alvo é sorteada em blocos de três.
- Em A e B, a F121 mediu a candidata **com** Worker contra a base **sem** Worker. Por isso o segundo controle é a v2.97 com o mesmo Worker (`7bf25bc`): ele separa o recorte do Worker. Em C, os dois controles são a v2.97 pura.
- 120 trios por condição (120 páginas da candidata, 240 de controle), com A, B e C embaralhados em cada rodada. Depois, só C até o prazo, porque é a mais rara.
- A para no índice 28 e C no índice 3, para caber no tempo. Parar depois não altera os quadros já lidos. B vai inteira.
- Quadro comum: o hash mais frequente da base no acervo da F121. O RGBA de todo quadro diferente fica gravado.

## Critério

Reprova se qualquer um ocorrer:

1. Taxa de páginas com variante maior na candidata, por condição ou no total (Fisher, uma cauda, p < 0,05), contra os dois controles somados. A conta só contra o segundo controle também é publicada.
2. Amplitude acima da que a v2.97 mostra na mesma condição, somando acervo e esta campanha, ou diferença em elemento que a v2.97 não varia. Referência geral: 1 a 3 níveis, máximo 19. Em C vale a faixa própria da base, que já chega a 40.
3. Estado, física ou câmera diferente dentro do trio.
4. Um mesmo hash exclusivo da candidata repetido de forma clara: 3 ou mais vezes sem sair em nenhum controle.
5. Por software, um hash da candidata que se repete e a v2.97 (com o mesmo Worker) não dá.

**Controle positivo.** O recorte plantado 1 e 2 px da camada curto demais (`plantar.py`, `corte.mjs`) tem de ser acusado pelo critério 1 em pelo menos uma condição. Um px a menos já muda 195 px da camada na Cima4 e 86 na Tudo Caro; a candidata intacta muda zero. Sem isso o resultado é INCONCLUSIVO.

**Teto.** Parar às 08h45. Menos de 120 trios numa condição: INCONCLUSIVA nela. Desvio repetido e claro cedo: parar e reprovar.
