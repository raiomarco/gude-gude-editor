# Regra pré-registrada para cenas variáveis (G194 — item 2)

Esta regra é escrita e congelada **antes** de comparar a candidata (`d9377623`) contra a base (`d0b95eca`) em qualquer cena que varie na Etapa 1 (v2.97 5× contra ela mesma). A implementação exata está em [`regra.mjs`](./regra.mjs).

## 1. Coleta
Para cada cena classificada como variável (menos de 5/5 hashes iguais na Etapa 1, ou variação descoberta na 6ª tomada de sanidade da base):
- Coletam-se **10 tomadas independentes** da base $V_1, \dots, V_{10}$ e **10 tomadas independentes** da candidata $C_1, \dots, C_{10}$, cada tomada em um processo Chrome próprio (`--headless=new --use-angle=metal`, confirmação CDP de `2d_canvas: enabled`), intercalando $V$ e $C$ para evitar viés temporal.
- Estado lógico (`i160.estado()` e assinatura da física) continua exigindo **igualdade exata 10/10**; qualquer divergência de estado reprova diretamente como `DIFERENTE`.

## 2. Estatísticas de taxa e tamanho
Sobre as 20 imagens ($N = 20$), calcula-se a matriz de distâncias $20 \times 20$ em três métricas para todo par $(I, J)$:
1. **Taxa de diferença**: $d_{\text{taxa}}(I, J) = \mathbf{1}[n(I, J) > 0]$ (se há pelo menos 1 pixel diferente).
2. **Tamanho em pixels**: $d_n(I, J) = n(I, J)$ (contagem de pixels onde qualquer canal RGB difere).
3. **Tamanho em intensidade**: $d_m(I, J) = \max_{x,y,c \in \{R,G,B\}} |I_c(x,y) - J_c(x,y)|$ (maior diferença absoluta de canal, 0..255).

Para cada métrica $d$, computa-se a **distância de energia** entre $V$ e $C$:
$$E(d) = 2\,\overline{d}_{VC} - \overline{d}_{VV} - \overline{d}_{CC}$$
onde $\overline{d}_{VV}$ é a média nos $\binom{10}{2}=45$ pares da base, $\overline{d}_{CC}$ nos 45 pares da candidata e $\overline{d}_{VC}$ nos $10 \times 10 = 100$ pares cruzados.
- $E(d) = 0$ quando $V$ e $C$ vêm da mesma distribuição;
- $E(d) > 0$ quando $C$ se afasta de $V$ em taxa de diferença, número de pixels, intensidade ou distribuição de estados discretos (inclusive se $C$ for determinística mas num estado fora do suporte de $V$).

## 3. Critério de decisão
Executa-se teste de permutação unilateral determinístico (10.000 permutações dos rótulos $V/C$, semente fixa `20261225`) para obter $p_{\text{taxa}}, p_n, p_m$ e $p_{\min} = \min(p_{\text{taxa}}, p_n, p_m)$.
Com significância global $\alpha = 0{,}01$ e correção de Bonferroni para as 3 estatísticas ($\alpha_{\text{teste}} = 0{,}01 / 3 \approx 0{,}00333$):

- **`DIFERENTE`**: se $p_{\min} \le 0{,}00333$ **ou** se os suportes forem disjuntos ($\min n_{VC} > \max n_{VV}$) **ou** se houver divergência de estado.
- **`SEM_CONCLUSAO`**: se não for `DIFERENTE`, mas $0{,}00333 < p_{\min} \le 0{,}05$ (zona cinzenta) **ou** se a estimativa empírica de poder indicar falta de poder para distinguir a escala de defeito avaliada.
- **`CABE_NA_BASE`**: se $p_{\min} > 0{,}05$, estados 100% iguais e poder reportado explicitamente.

## 4. Menor defeito visível pela regra
Para cada cena variável (e também para um cenário sintético calibrado com ruído de 5 a 21 pixels como o observado na RTX, caso todas as cenas no Metal sejam determinísticas), `estimarMenorDefeito80` calcula por simulação bootstrap sobre a distribuição real da base qual é o **menor acréscimo de pixels** $\Delta n$ (com $\Delta\text{cor} = 1$) detectado com **poder $\ge 80\%$** no nível $\alpha = 0{,}01 / 3$.
