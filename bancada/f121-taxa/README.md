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

# Resultado (23/12, coleta das 05h38 às 06h29)

**REPROVADA.** Na Cima4, DPR 2, sem Worker, os três hashes de 20/12 (`1d6af7db`, `bcd6f21d`, `2540bd95`) voltaram idênticos em 3 de 29 páginas da candidata e em nenhuma das 58 da v2.97. Cumpre o critério 4 (hash exclusivo repetido 3 vezes). A coleta parou ali, como previsto.

| cond. | candidata | v2.97 pura | 2º controle | p, contra os dois | p, só o 2º | taxa que seria vista em 80% das vezes |
|---|---:|---:|---:|---:|---:|---:|
| A | 0/29 | 0/29 | 1/29 | 1,00 | 1,00 | 18% |
| B | 3/28 | 2/28 | 4/28 | 0,63 | 0,79 | 35% |
| C | **3/29** | 0/29 | 0/29 | **0,034** | 0,118 | 14% |
| total | 6/86 | 2/86 | 5/86 | 0,24 | 0,50 | 13% |

- O p de C é nominal: a parada foi decidida olhando os dados, o que o deixa otimista. Só contra o 2º controle ele não passa de 0,05. O que sustenta a reprovação é a repetição exata. Somando as 305 tomadas da base no acervo, são 3/29 contra 0/363 para esses hashes e 1/363 para qualquer variante nesses quadros.
- As 3 páginas estavam na terceira posição do trio: 3/10 da candidata ali, contra 0/19 da v2.97 na mesma posição (p = 0,033). Nas outras posições, 0/19 e 0/39. A tomada de 20/12 também era a terceira página.
- `fea009ef` (A), `608ffeef` e `d01e8ee7` (B) não voltaram em nenhum lado.
- Estado, física e câmera iguais nos trios válidos. Um trio de B falhou na abertura da página (n 86) e ficou fora.

## Amplitude e lugar

| cond. | candidata | v2.97 na campanha | v2.97 no acervo |
|---|---|---|---|
| A | sem variante | 13 (3.977 px) | 3 |
| B | 3 (até 152 px) | 1 (até 426 px) | 4 |
| C | 26 (55.327 px) | sem variante | 40 (41.994 px) |

Em C a diferença é um ladrilho inteiro: só as bordas da pista mudam, em x de 2087 a 2645, sem relação com as pedras ([mapa](dados/mapas/C1-candidata-diferenca.png)). A variante da base no acervo é do mesmo tipo, no ladrilho vizinho da esquerda ([mapa](dados/mapas/C1-v297-acervo-diferenca.png)). O critério 2 não reprova.

## Controles

- Erro plantado de 1 e 2 px: acusado em todas as 12 páginas da RTX (6 na fumaça, 6 na campanha) e nas 2 por software. Na campanha, cada um deu 3/3, p = 1,4e-4 no total. Por condição há só uma página de cada, então o p isolado vai de 0,017 a 0,12.
- Software: 16 casos (Tudo Caro e Cima4, DPR 1 e 2, com e sem Worker, corrida e seis cortes), um trio cada, zero diferença na candidata.

## Leitura

O recorte não erra a sombra: a camada é idêntica e o software também. A hipótese é que ele muda o ritmo ou a ordem dos comandos e, com isso, a chance de a placa rasterizar aquele ladrilho do outro jeito. **Não foi testada.**

## Sem prova

- As 120 repetições por condição: a coleta parou em 28 a 29. A e B, sozinhas, ficam inconclusivas.
- A taxa real em C e o efeito da posição na página.
- Se a v2.97 consegue produzir exatamente esses três hashes. Em 363 tomadas, não produziu.

Refazer: `bancada/f121/preparar.sh`, `plantar.sh`, `adaptar.py`, `comum.py`, `unidade.sh`. Reanálise só com o acervo: `python3 analisar.py rtx --pixels`.
