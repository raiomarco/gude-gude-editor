# F131c: a variante da integração é da candidata ou da placa?

Medido no surge de 21/12/2026 23h35 a 22/12 04h20 (RTX 4090, driver 620.85.02, Chrome 159.0.8154.6).

## Resposta

**Nesta amostra, a candidata (13 PRs) não é mais instável que a v2.97. A v2.97 varia sozinha, na mesma condição, com a mesma frequência e amplitude.** O `aad3b9de` não voltou, em nenhum dos lados. Por isso não está provado de onde veio aquela imagem específica.

Grau de certeza: razoável de que o fenômeno é a instabilidade de raster que a v2.97 também tem; nenhuma prova direta sobre o `aad3b9de`. Pela regra do `bancada/AGENTS.md` (desvio que só a candidata produz precisa aparecer na base), **esse hash continua sem baixa formal**.

## Amostra

253 repetições válidas (127 da condição (i), 126 da (ii)), navegador novo a cada uma. A meta era 300 de cada e não foi alcançada; o prazo era 04h20. Os pares (i)/(ii) se alternaram. Todas as 253 bateram com a F131 em estado, câmeras, fases e cortes.

| condição | posição | lado | páginas | com variante |
|---|---|---|---|---|
| (i) | 1 | v2.97 | 127 | 5 (3,9%) |
| (i) | 2 | v2.97 | 127 | 9 (7,1%) |
| (i) | 3 | 13 PRs | 127 | 6 (4,7%) |
| (ii) | 1 | v2.97 | 126 | 6 (4,8%) |
| (ii) | 2 | v2.97 | 126 | 6 (4,8%) |
| (ii) | 3 | v2.97 | 126 | 6 (4,8%) |

Teste exato de Fisher: candidata 6/127 contra v2.97 32/632, p = 1,00. Só a posição 3: 6/127 contra 6/126, p = 1,00. Posições 1 e 2, (i) contra (ii): p = 0,84.

No `queda` (índices 0 a 12): 2 páginas com variante, as duas v2.97 (quadro 12, `0bfc4ea1`, que a F131 já tinha visto na base); candidata 0/127. No quadro 10: 0 em 759 páginas.

## O que a amostra permite concluir

- 37 hashes diferentes do comum: 30 só na v2.97 e 7 só na candidata. Dos 37, só o `0bfc4ea1` estava no acervo da F131 e da F131b. **Hash nunca visto é o normal dessa instabilidade**, então não basta para acusar a candidata.
- `aad3b9de`: 0 em 127 trios com a candidata. Pela regra de três, o limite superior de 95% é cerca de 2,4% por trio. Um evento de 1 em 300, como o `0708de4b` da F131, não seria visto de forma confiável.
- `0708de4b`: 0 vez.
- Diferença de taxa pequena entre os lados não é detectável com este tamanho.

## Pixels

Todos contra o quadro comum do mesmo índice; alfa nunca muda. Entre 1 e 5.261 pixels, quase sempre com diferença de 1 a 3 níveis (máximos: 8 num quadro e 19 em 3 pixels de outro, os dois só na v2.97). Tabela completa em [dados/analise.txt](dados/analise.txt).

Nos mapas abertos ([16](dados/mapas/normal-16.png), [45](dados/mapas/normal-45.png), [70](dados/mapas/normal-70.png) e [queda 12](dados/mapas/queda-12.png)) as diferenças estão nas arestas dos canhões, não nos ladrilhos do chão. Os demais quadros não foram olhados um a um.

[dados/sobreposicao.txt](dados/sobreposicao.txt): nas 7 variantes só da candidata, as três grandes de `normal` 16, 37 e 19 repetem de 56% a 96% dos pixels (posição e valor) numa variante da v2.97 do mesmo quadro. A do 45 repete 16%, e as três de 1 pixel não repetem no mesmo quadro. O controle v2.97 contra v2.97 também vai de 0% a 100%.

## Hipóteses

- (A), raster instável da v2.97: compatível com o que se viu (a v2.97 varia sem Worker e sem os PRs). O lugar visto foi aresta de canhão, não ladrilho.
- (B) Worker, (C) atlas, (D) sombra do bloco 4: **não testadas**. O passo 6 só valia se o `aad3b9de` saísse só na candidata.

## Em que difere da F131

- Um trio por caso; o `queda` para depois do quadro 12.
- Sem o prelúdio de repinturas (`repinturas.mjs`, navegador à parte) do `perfil.sh`.
- O RGBA é enviado também quando o quadro difere do comum, mesmo com o trio igual.
- A ref local `bancada-2.9` não existe mais; usado o commit `240b787` do fork.
- A carga variou de 22 a 102 (medida ao fim de cada repetição); só se começava com load1 até 60. A carga da coleta original não foi comparada.

A fidelidade foi conferida antes com 3 repetições de fita inteira: estados `bc2d8649` (`normal`) e `06542fde` (`queda`), prefixo, câmeras, fases e cortes iguais aos da F131.

## O que ficou sem prova

- A origem do `aad3b9de`; o RGBA dele nunca foi gravado, então não há pixel para descrever.
- Se o Worker, o atlas ou a sombra mudam a frequência.

Se for preciso dar baixa no hash: mais repetições com `campanha.py`, ou a repetição dirigida do quadro 10.

## Refazer

```bash
mkdir -p /tmp/gude-f131c-t
bash bancada/f131c/preparar.sh
bash bancada/f131/navegador.sh /tmp/gude-f131c-t
python3 -I bancada/f131c/comum.py /tmp/gude-f131c-t/comum.json
python3 -I bancada/f131c/adaptar.py /tmp/gude-f131c-t/visual
# como unidade: campanha.py campanha 600 <prazo em epoch>
python3 -I bancada/f131c/analisar.py
```
