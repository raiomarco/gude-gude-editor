# F97 · Arrasto no editor da v2.95

## Alterações

- `v295/avisos-pares` · `25e8a3ea88f325569be07fd30be644cd78d80b6e` sobre `2964053`. Em cada recálculo do gesto, a chave copia os números de entrada de cada voo já montado. Uma mudança de qualquer peça que afete esses números gera um voo novo. Cada par guarda os pontos e a força ou a ausência de interseção. Os dois voos precisam ser os mesmos, na mesma ordem. O teste de chão, o contorno e os avisos usam a pista atual. A cada recálculo, um novo mapa substitui o anterior. O editor libera esse mapa ao terminar ou cancelar o gesto e na análise completa. O intervalo original de 120 ms permanece.
- `v295/botao-caixa` · `e4d8a225b742828ea5f3152361b717526048911e` sobre `f350038`. O botão consulta as paredes de `montarPista` depois dos encontros. A divisão da v2.95 em cápsulas menores só acontece nos colisores da física. Cada caixa envolve até 32 segmentos. A busca mantém a projeção e a comparação estrita originais, com folga de 1 px só no descarte pela caixa. Com menos de 32 botões ou 512 segmentos, usa a busca direta.

## Equivalência

Os braços a, b, c, d, e são respectivamente `b340a53`, `2964053`, `f350038`, `25e8a3e` e `e4d8a22`. As referências vêm de `6b8e269` em `bancada-2.95`.

- [Sonda de janela da RTX](ev/gpu.log) em Xvfb próprio. Chromium com canvas e raster acelerados e ANGLE sobre Vulkan.
- Física com 44 casos e 6 sondas v2.95 em cada braço. [a](ev/fisica-a.log) · [b](ev/fisica-b.log) · [c](ev/fisica-c.log) · [d](ev/fisica-d.log) · [e](ev/fisica-e.log).
- [225 montagens e 170 análises](ev/igualdade.jsonl) comparadas com a respectiva base e com a v2.95. A montagem completa exclui somente a duração medida de abrir encontros. A comparação profunda verifica números com Object.is, inclusive sinal do zero. A fita verifica ordem, pontos, força classificada, chão, centro, contornos, avisos e contadores de recálculo. Na primeira instrumentação a contagem esperada para mudar a área de um canhão era um. A [sonda](ev/aliases.log) mostrou que canhões iguais compartilham a área, e a fita final verifica ambos os casos. Os avisos já eram iguais na primeira conferência.
- Imagem dirigida no editor, 128 quadros dos avisos e 120 dos botões por raster e por referência, sem diferenças de câmera efetiva nem de RGBA. DPR 1 e 2, relógio de encontros de 2 e 9 ms, arrasto por eventos de ponteiro, botão passando de chapado a livre. [RTX](ev/pixels-rtx.log.gz) · [software](ev/pixels-software.log.gz).
- R5 e seis cortes registram em cada arquivo os controles, os hashes por quadro e suas variantes, a câmera efetiva na comparação de estado e os resultados de cada referência. A R5 inclui o Testar em 3D e Simples com 64 botões e 919 paredes, 31 botões chapados. A matriz usa a árvore combinada com `6ff4580` em todos os braços com Worker.
- [Combinações das branches](ev/merge.txt).

## Medição

A janela mede o tempo da chamada do quadro em que ocorre o recálculo, com o custo anterior dos encontros fixado em 9 ms. São cinco rodadas com os quatro braços em ordem alternada. Cada tomada usa a mediana de oito movimentos, incluindo o primeiro. Dentro de cada rodada, a referência direta é a média de duas tomadas da base da branch. A/A é a diferença absoluta entre elas dividida por essa média. A redução percentual e o A/A da tabela são medianas dos percentuais por rodada. Os tempos em ms são medianas independentes. O tempo de sincronização com leitura de um pixel está registrado separadamente. O perfil A usa RTX e CPU nativa. O perfil B usa SwiftShader e CPU desacelerada 4×. [A](ev/ganho-rtx.log.gz) · [B](ev/ganho-software.log.gz).

| Perfil | Arrasto | v2.95 ms | Base direta ms | Nova ms | Redução | A/A |
|---|---|---:|---:|---:|---:|---:|
| A | 2 canhões | 2,35 | 2,25 | 1,90 | 9,3% | 11,0% |
| A | 16 canhões | 33,80 | 18,70 | 8,60 | 57,2% | 5,4% |
| A | 198 canhões | 1.781,70 | 153,45 | 71,90 | 53,5% | 6,7% |
| A | 16 botões | 13,10 | 12,13 | 11,35 | 5,9% | 10,3% |
| A | 64 botões | 21,00 | 18,40 | 7,55 | 58,7% | 7,1% |
| B | 2 canhões | 9,05 | 7,30 | 7,45 | −3,8% | 16,4% |
| B | 16 canhões | 96,45 | 57,30 | 26,25 | 53,1% | 6,8% |
| B | 198 canhões | 6.576,25 | 630,03 | 259,55 | 54,6% | 7,6% |
| B | 16 botões | 91,15 | 71,00 | 72,75 | −12,8% | 5,6% |
| B | 64 botões | 132,30 | 102,68 | 48,25 | 52,0% | 3,2% |

Nos dois perfis, o ganho superou o A/A nas cinco rodadas com 16 e 198 canhões e com 64 botões. Não há ganho demonstrado com 2 canhões ou 16 botões. [Escolha da guarda](ev/limiar.log) com filtro experimental sempre ativo para medir a montagem em 24 combinações. Em 7.903 segmentos, com 16 botões o ganho foi de 0,86 ms para um A/A de 0,89 ms. Com 32, foi de 2,95 ms para 0,64 ms. Com 64, foi de 7,05 ms para 1,90 ms. A pista de 631 segmentos já teve ganho de 0,22 ms com A/A de 0,03 ms e 32 botões. Na de 127 segmentos, a diferença absoluta ficou abaixo de 0,1 ms.

## Resultado da matriz

A [consolidação](ev/resumo.jsonl) registra por branch e por referência 6.512 quadros na R5 e 3.008 na F85, com 16 combinações em cada bateria. Não houve divergência de estado, câmera ou RGBA nem variantes de hash. As fitas da F85 guardam a abertura e 93 quadros por pista, com seis cortes na Maratona e seis na Tudo Caro. As contagens não somam duas vezes o mesmo quadro da candidata usado contra as duas referências.

Para conferir os arquivos, a partir da raiz do fork com as refs disponíveis, execute `bash bancada/f97/preparar-diretorio` na branch de auditoria em ambiente com o diretório temporário livre. Em `/tmp/gude-f97-run`, `node resumo.mjs`, `node juntar.mjs` e `node contraprova.mjs` leem os registros. Os roteiros de execução da matriz incluem publicação no fork e são registro da rodada original. Os arquivos de cada etapa têm a primeira linha de carga e, em seguida, os registros JSON da fita.

## Contraprova e entrega

Com 16 botões em software, a primeira série indicou uma piora de 12,8% com A/A de 5,6%. A [contraprova de 12 rodadas](ev/reteste.jsonl) repetiu duas vezes cada permutação dos braços base, controle e candidata. A mediana foi de 53,10 ms nos controles e 51,48 ms na candidata. A redução pareada de 5,9% ficou dentro do A/A de 7,9%. A piora não se repetiu. Não se recomenda a mudança por esse cenário. [Dados brutos](ev/b16-reteste.log.gz).

[Leitura das refs no fork](ev/readback.tsv) confirmada após push atômico sem force. Cada branch tem um commit. O merge-tree passou nas 30 verificações direcionadas, incluindo a combinação entre as duas novas branches nos dois sentidos.

A sondagem de limiar precedeu a guarda definitiva. Para reproduzir apenas essa sondagem, use na cópia de teste em e os dois limites iguais a 1 e a numeração dos botões do gerador de `84419c8`. As provas e medições em janela usam a guarda definitiva e números individuais.
