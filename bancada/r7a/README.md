# R7a · O que portar para a v2.96

**Manter os 14 PRs em avaliação e reduzir o PR 4 ao que falta.** Onze mesclam limpo com a v2.96. O 4 conflita só em comentário, o 7 pode entregar uma velocidade errada ao controlador da arena e o 9 precisa preservar o quique configurável. A mudança de maior impacto na prova visual também afeta corridas comuns durante a queda com zoom.

Base anterior `b340a53`, nova `d4de0347300e3155a73b84eea5722d63e35443f7`. A [bancada-2.96](https://github.com/raiomarco/gude-gude-editor/tree/992da964ec51a2a86dd04f389920a29acabe0d75/bancada) parte de `6b8e269`, com 195 linhas acrescentadas e nenhuma removida. A raiz dessa branch conserva o jogo da v2.95. Os testes da base apontaram para uma árvore separada de `d4de034`. Os portes abaixo são cópias locais para pesquisa. Nenhum head publicado de PR foi alterado.

## 1. Física normal

**44/44 casos e 6/6 sondas iguais.** Rodei o conferidor intacto de `6b8e269` contra o jogo de `d4de034`. Em outra execução, gravei as séries com os mesmos parâmetros usando a v2.96. Cada JSON coincidiu byte a byte com o correspondente de `b340a53`. Uma terceira execução, com o conferidor ampliado, leu as sete referências novas e repetiu **56/56**. São 6.285 resumos anteriores e 360 novos. As assinaturas finais, contadores, observações, cortes, grades e estados de desenho das quedas também conferem. O estado de desenho da prova física não mede pixels.

| Série | Conferidor anterior × v2.96 | v2.96 × referências novas | Resumos |
| --- | ---: | ---: | ---: |
| Oficiais | 8/8 | 8/8 | 480 |
| Extras, inclusive checkpoint | 9/9 | 9/9 | 3.455 |
| Estresse | 10/10 | 10/10 | 600 |
| Queda | 16/16 | 16/16 | 190 |
| Botão e porta | 1/1 | 1/1 | 1.200 |
| Sondas v2.95 | 6/6 | 6/6 | 360 |
| Sondas v2.96 | — | 6/6 | 360 |

Em corrida, `criarMundo` inicializa `batalha: null`. Sem escala, o raio do colisor continua 10,5 px. Sem `c.quique`, a restituição continua 0,2. Sem `c.fixa`, a caixa continua quebrando. O passo mantém o laço normal dos turbos. O novo helper só é consultado por quem o chama. A troca de versão conserva os limiares do portal e do bumper.

[Saída v2.95 × v2.96](evidencias/v295-contra-v296.txt) · [Repetição v2.96](evidencias/v296-aa.txt) · [SHA-256 dos 13 arquivos](evidencias/referencias.sha256)

## 2. Referências da arena

O editor público menciona `arena.js`, mas a árvore de `d4de034` não traz o módulo nem instala um controlador de batalha. As [seis sondas](https://github.com/raiomarco/gude-gude-editor/blob/992da96/bancada/casos-v296.mjs) montam uma reta, instalam callbacks determinísticos e usam o Rapier publicado. Cada uma registra 60 passos com K = 1. Elas testam os pontos de integração públicos. A escolha real de alvos, a vida dos jogadores e o ciclo completo dos anéis ficam fora desta prova.

| Sonda | Resultado observado em d4de034 |
| --- | --- |
| arena-batalha | 120 chamadas de `empurrar`, 60 de `depois`. CCD ligado a 18 m/s e desligado a 4. O controlador muda a direção sobre dois turbos e conserva os vetores até o fim de cada passo |
| arena-tamanho | Escala 2, raio 21 px e massa 1,53938. As velocidades se invertem no passo 4. Remover o piso após o passo 20 derruba as duas no 21 |
| arena-turbo | Na sobreposição a resposta é o bloco 6, depois o 7 ao cair o 6, depois null. Também há pontos exclusivos, ponto fora do polígono na mesma célula e célula vazia |
| arena-fixa | Restituição 0,9. A bola volta no passo 2 com vx −5,940448 m/s. A caixa fica inteira e seu colisor desliga ao cair o bloco |
| arena-quique-zero | Restituição 0. A bola volta no passo 2 com vx −0,594045 m/s. Detecta troca indevida de `??` por `||` |
| arena-quebra | Mesma caixa sem configuração. Restituição 0,2, quebra no passo 1, 12 pedaços |

**Controle adicional.** Na base e nas cópias 7 corrigida, 8, 9 e 8+9, três mundos sobre a mesma pista mantiveram raios 10,5 / 21 / 21 px e turbos 7 / 6 / 6 após a retirada do primeiro turbo só no primeiro mundo. Antes da largada houve um impulso e nenhuma chamada a `depois`. Após a largada, um de cada. Sem turbos, `gradeDosTurbos` é nula e a chamada direta a `turboEmbaixo` lança TypeError na própria base. Distinguir esse caso de um ponto fora do turbo em grade existente. Proteger o chamador quando a pista puder vir sem grade.

[Comandos e parâmetros](https://github.com/raiomarco/gude-gude-editor/blob/992da96/bancada/v296.md) · [JSON novo](https://github.com/raiomarco/gude-gude-editor/blob/992da96/bancada/referencia-d4de034-v296.json) · [Controles](evidencias/limites.jsonl) · [12/12 sondas em cada cópia](evidencias/sondas-portes.txt)

## 3. Decisão por PR

A = rebase textual limpo e otimização ainda aplicável. B = conflito. C = absorção parcial. D = caminho novo ou integração que merece prova dirigida. D pode coexistir com A ou B. Para os demais PRs além do 4, a indicação de benefício se baseia no código ainda presente e nas medições anteriores da bancada. Nesta rodada medi o tempo do 4 e executei as sondas nas cópias de física. As demais linhas indicam o que verificar na R7b.

| PR · head | Classe | Decisão e cobertura |
| --- | --- | --- |
| 4 · c80317e | B C | Descartar a parte já absorvida e conservar o comentário de d4de034. Portar a partir de `ordemDosBlocos9`, em dois commits para separar Ligação e geometria. Resultados abaixo |
| 7 · 59a36b3 | B D | A inserção de `turboEmbaixo` disputa a posição de `velocidadeEm` e `posicaoEm` antes de `passo`. Manter as três funções e o bundle. Preservar CCD e a vida útil da velocidade passada a `empurrar`. Repetir com o bundle original e o acelerado |
| 8 · 4dd5ddb | A D | A grade fina continua densa na base. Batalha pula a direção da zona, mas o teste do piso por centro e o recálculo pós-corte continuam ativos. Testar bordas, vazios, escalas 1 e 2, corte e queda. A grade dos turbos é outra, de 120 px |
| 9 · e156035 | B D | Dois trechos de `criarMundo`. Conservar as grades de `p`, acrescentar `batalha: null` a cada mundo e usar `setRestitution(c.quique ?? 0.2)` na caixa preparada, com o espalhamento de `c` que preserva `fixa`. Manter raio em `colocarBolinhas`, ordem das cápsulas e cópia das grades antes de retirar blocos. Repetir a quente e com mundos simultâneos |
| 11 · e4d8a22 | A | A montagem do editor e os lotes de paredes de botões seguem independentes da arena. Comparar ordem das conexões, encontros, larguras, avisos e limites de 32 botões e 512 paredes. Revalidar junto ao 22 |
| 13 · bb34b60 | A D | A base adianta ladrilhos. O PR compartilha texturas, atlas e miniaturas. O atlas agora recebe `z * cresce`. Verificar escala efetiva exata, troca de skins, reaproveitamento e descarte, ida e volta de zoom, textura sob anéis e sombra após queda. A miniatura continua no caminho simples |
| 14 · 205daab | A | Preservar a leitura da análise em Abrir e os links do novo início. Testar nome, tema, ordem, `jogo`, passagem por Testar, editar e regerar. Ao integrar o 19, invalidar também `chaveDaPistaDoTeste` quando `teste.pista` virar null, ou exigir pista presente antes de reutilizar |
| 16 · 26be235 | A D | Mantém diagnósticos e controle da carga. Exercitar falha de desenho 3D, recuo ao 2D, Rapier tardio, Recomeçar e câmera de checkpoint. O fade é CSS em index.html, sem acionador da tela de corrida no editor publicado |
| 17 · 97eb88f | A D | O Worker recebe pista e opções. Escala, caixa e Map de contornos podem ser clonados. O controlador com funções não atravessa `postMessage`. Testar transporte dos dados e evitar simular batalha como corrida ordinária. Ver limite abaixo |
| 18 · 25e8a3e | A | A grade de pisos e os pares de voos dos avisos do editor continuam úteis. Conferir invalidação de trajetórias, ordem, arrasto, desfazer e casos de 4 canhões e 48 pisos. Os impactos da batalha são outro caminho |
| 19 · a630813 | A D | Preserva liberação do Testar e cancelamento do quadro e da carga. Sair durante tremor e após a queda, voltar, reabrir e medir retenção de `d.adiantados.m`, sombras, atlas e desenhos antigos. Integrar com 14, 16 e 17 |
| 20 · e04671c | A D | Continua válida a caixa de `pista.pisos` por identidade. Distinguir caixa estática de contornos vivos. Comparar câmera, pinça, roda, redimensionamento e piso com mais de 64 mil pontos. Cruzar o limiar do raio mínimo sem alterar a câmera para compensar |
| 21 · 5117a08 | A | O índice de paredes do ponteiro segue em editor.js. Verificar precedência dos polígonos, sobreposições, zoom e reconstrução após edição |
| 22 · c9f678e | A | A classificação por faixas é de `ladosDasParedes` na montagem. Os anéis prontos do desenho não passam por ela. Verificar extremidades de faixas, emendas, polígonos grandes, coordenadas não finitas e igualdade dos lados com 11 |

[Árvores e heads completos](evidencias/mesclas.tsv) · [91 pares de heads da v2.95](evidencias/pares.tsv). Entre si conflitam 14+16 em editor.js e externo.js e 16+17, 16+19 e 17+19 em externo.js. Os outros pares limpos ainda podem interagir em execução, como 14+19. Todos têm `b340a53` como base comum com a v2.96.

### PR 7 · um conflito resolvido só pelo texto ainda falha

Na cópia que preserva os três helpers, `v0` pode apontar para `sim.leituraDoPasso`. Ao guardar o vetor da primeira bola até `depois()`, a sonda leu **(3,98009944, −0,03316750)** onde a base ainda tinha **(18, 0)**. O passo já tinha reutilizado o objeto. A cópia que chama `sim.batalha.empurrar(b, b.corpo.linvel())` após o CCD e mantém o `continue` passou nas 12 sondas. Outra saída é reservar o getter original para `v0` em batalha. A falha demonstrada é a referência que escapa para um consumidor externo. O jogo público não permite verificar se o controlador real guarda o vetor. [Falha reproduzida](evidencias/pr7-leitura.txt)

### PR 17 · alcance do Worker

Em `externo.js`, as opções do Testar são quantidade, semente e lugares. Em `teste-worker.js`, criar chama `criarSimulacao` e já emite o retrato. Não há instalação de `sim.batalha`, tratamento de comando de corte de anel ou transmissão de vida e alvo. O retrato de caixa só informa quando quebrou. O Testar publicado é de corrida. Na R7b, comparar os dois motores nas corridas, provar as propriedades clonáveis e executar a sonda de callbacks dentro do Worker por um adaptador de teste, identificando esse ensaio separadamente. Se houver entrada de batalha, usar o caminho local até inicializar um controlador equivalente dentro do Worker e provar eventos, quedas, reinício e recuo. Aprovar as sondas locais por si só não atesta batalha no Worker.

### PR 4 · o que já entrou

Em `codigo.js`, comparei o prefixo inteiro até `ordemDosBlocos9` nos três commits, removendo só linhas de comentário. O resultado é idêntico a `d4de034`. O [extrator](roteiros/extrair.sh) faz os três diffs e para se houver diferença. Na comparação direta do arquivo com `f96512a` só mudam a posição do comentário sobre ordem e o texto da medição.

| Linhas em d4de034 | f96512a, 342e314 e c80317e |
| --- | --- |
| 305–316 | O comentário de ordem mudou de lugar. Mesmos laços de `primeiroEncaixe` por minha ponta e depois pela outra. Mesmo retorno com i, o, modo, meu, dele ou null |
| 317–322 | Mesmos lista, posto, encaixes e último. Primeiro índice ainda livre que já tem encaixe |
| 323–330 | Mesma distância por `Math.hypot`, desempate por ordem com comparação estrita, primeira peça livre, guarda de coordenadas inteiras e inserção |
| 331–333 | Único conflito textual no merge com c80317e. Datas e medições diferentes. Preservar o comentário do autor |
| 334–343 | Mesmo vizinho recém-inserido, mesma exclusão de postos ou já conectados, entrada antes de saída com `??`, mesma lista devolvida |
| 752 em diante | O modo 0 delega à rotina acima. No autor e em f96512a os modos 1–3 ainda varrem todas as peças já postas. Aqui começa o trabalho que sobra |

**342e314.** Só com Ligação são tentadas as quatro ordens. Manter `evita` por modo, primeiro encaixe elegível e `pontas` na ordem original. Se travar, priorizar a saída da Ligação como solta antes da distância. Calcular a ordem uma vez por tentativa e entregá-la à escrita e à validação, inclusive no modo 0.

**c80317e.** Reutilizar também o alvo de escrita e validação. Eliminar pontos dos pisos já acrescentados pelas zonas, podar só o interior estrito para pelo menos 32 pontos, guardar eixos e projeções próprias, encerrar a projeção alheia ao confirmar sobreposição. Preservar margem e ordem dos pares que se tocam. A v2.96 mantém todas essas operações antigas. A configuração de caixa fixa da arena não é um novo tipo de bloco serializado.

#### Paridade e ganho restante

A = d4de034. B = d4de034 com o trecho a partir de `ordemDosBlocos9` de 342e314. C = o mesmo com c80317e. Em todos os três, `versao.js` e os outros módulos são os da v2.96.

* **A = B = C** em 297 códigos e leituras no automático e formato 9, 57.219 bytes, 149 pistas no automático (67 com Ligação), 4.165 cascas, 2.684 pares. As 5 recusas coincidiram (limite da Maratona, nome de Funil com Pinos e formato 9 de Canhões 198). Outras 4.000 nuvens de pontos deram a mesma casca em A e C.
* O teste dirigido de Ligação comparou cada variante com A em 5 pistas × 3 versões de entrada × automático e modos 0–3 forçados. **75/75 códigos e leituras** por variante, 9.738 bytes e 4.000 ordens extras por variante. As baterias se sobrepõem.
* A igualdade de bytes vale **contra d4de034**. No controle de versão com `bumper-e-caixa` e formato 9, a entrada 2.9 escreve 2.9 nos dois jogos. A entrada 2.95 escreve 2.96 na nova base e 2.95 na anterior, com hashes diferentes. É a escolha de versão em `codigo.js` linha 271.

[Paridade geral](evidencias/codigos.jsonl) · [Ligação B](evidencias/ligacao-pr.jsonl) · [Ligação C](evidencias/ligacao-codificar.jsonl) · [Controle de versão](evidencias/limites.jsonl)

| Código completo em Node | A ms | B ms | C ms | Ganho B sobre A / ruído A/A | Ganho C sobre B / ruído B/B |
| --- | ---: | ---: | ---: | ---: | ---: |
| 200 peças, 20 Ligações | 1.545,02 | 111,28 | 108,35 | 92,59% / 12,10% | −1,65% / 17,48% |
| 200 soltas | 79,72 | 73,53 | 79,42 | 7,84% / 6,63% | −7,29% / 6,99% |
| cima3 | 12,27 | 12,24 | 12,50 | 4,04% / 9,41% | 1,08% / 5,35% |
| Funis | 239,37 | 245,67 | 216,83 | 1,41% / 6,55% | 10,34% / 6,00% |
| Tudo Caro | 168,22 | 176,07 | 152,30 | 1,27% / 12,35% | 7,36% / 12,49% |

Dois aquecimentos e dez rodadas alternando A, A2, B, B2 e C, com conferência de bytes. Tempos medianos e mediana dos ganhos por rodada, calculados como 100 × (1 − novo/controle). Ruído é a mediana da diferença percentual absoluta de duas instâncias do controle. B superou o ruído em 10/10 rodadas na pista com Ligações. C superou B em 10/10 acima do ruído em Funis. Em soltas o resultado incremental é instável e merece contraprova em janela. No conjunto A → C, soltas ficou em 4,03% frente a 6,63% de ruído. [Tomadas](evidencias/tempos.jsonl) · [Medianas](evidencias/medianas.jsonl)

| Somente construir cascas e comparar pares | B ms | C ms | Ganho / ruído | Acima do ruído |
| --- | ---: | ---: | ---: | ---: |
| 20 Ligações | 16,87 | 16,09 | −0,46% / 6,99% | 3/15 |
| Funis | 102,64 | 90,91 | 12,67% / 9,47% | 11/15 |
| Tudo Caro | 82,26 | 64,09 | 22,39% / 8,76% | 13/15 |
| Maratona | 74,73 | 72,80 | 3,30% / 14,04% | 4/15 |
| cima3 | 3,62 | 3,16 | 14,87% / 10,58% | 10/15 |

Aqui o controle é a média de duas leituras B por trio, após três aquecimentos. Esta prova exclui a reutilização do alvo e isola as podas e projeções. **Há ganho nas pistas com geometria cara.** Manter a mudança separada da de Ligação e medir novamente em janela. A Maratona, com 276 blocos, só entra na medição geométrica. Estes tempos de Node em CPUs 18–19, com uma série de física concorrente em parte da coleta, servem para triagem. [Tomadas](evidencias/geometria.jsonl) · [Medianas](evidencias/medianas-geo.jsonl)

## 4. Imagens de referência

**Regerar F73, R5 e os seis cortes em d4de034. Acrescentar uma arena à F73 e manter todas as pistas atuais.** A R7a mede física e código. Nenhuma imagem nova foi aprovada aqui.

* Em `desenharLadrilhos` (linhas 2055–2098) a base deixou de copiar ladrilhos velhos por baixo dos substitutos transparentes. Isso vale também sem `contornos`. Uma queda com zoom em movimento pode agora revelar corretamente o buraco. Mesmo em corridas, a pintura e o descarte passaram por `pintarLadrilho`. Conferir a trajetória inteira do gesto.
* Em corrida comum o fator de escala é 1 e a sombra radial depende de contornos. A troca de versão por si só não prova alteração de todos os quadros. Refazer o controle A/A por perfil separa coincidências de fato das variantes antigas. As telas externas também mudaram de texto, ícones e links. O fade de entrada de 180 ms e saída de 300 ms está no CSS. Só medir a transição onde existir quem monte essa tela.
* Criar uma pista de bancada com ao menos dois anéis e centro, `contornos` em ordem externa para interna, `riscos`, `faixas`, caixa fixa e bola ampliada. Exercitar a sombra radial com largura inicial acima de 1.200 px, o furo do anel, saída do último chão e sombra vermelha. Capturar tremor antes e depois do oitavo quadro, adiantamento até 40 ladrilhos, zoom em movimento e parado por 120 ms, troca na queda e os primeiros 400 ms seguintes. Conferir se houve troca de ladrilhos adiantados de fato.
* Testar o limiar de `raioMinimo` nos dois sentidos. A altura física permanece `RAIO × escala` e o raio visível é o máximo entre essa altura e `raioMinimo / (zoom × DPR)`. Cruzar o limite de 48 px do atlas, 14 e 60 px do quadrado, alternar arena e corrida, skins, mortes, quedas, chegada e retorno ao zoom. Conferir o caminho 3D de `desenharQuadro` diretamente. O Simples público ainda usa RAIO fixo.
* Comparar RGBA, câmera efetivamente recebida por `desenharQuadro`, poses, placar e física por quadro em janela Xvfb, RTX confirmada e software, DPR 1/2, custos 2/9 ms, com e sem Worker nas rotas suportadas. Fixar também os tempos dos ramos novos. Se A/A variar, coletar frequências por perfil e quadro conforme AGENTS, com pelo menos cinco repetições na abertura instável, 30 extras para conjuntos variáveis e 300 da base para investigar variante exclusiva da candidata. Hash exclusivo sem reprodução na base reprova. Manter os seis cortes por pista, três seguindo a bola e três junto ao piso, tremor e queda completos. A cena sintética de arena complementa a prova do Testar.

## 5. Sequência proposta

Cada PR parte de d4de034 e passa isoladamente. A ordem abaixo orienta também as combinações. Exigir 44+6+6, controles específicos, imagem conforme AGENTS e ganho acima do A/A na operação prometida. A matriz completa da integrada deve partir da mesma base nova.

| Lote | Ordem | O que demonstrar além da bateria comum |
| --- | --- | --- |
| 1 · física | 8 → 9 → 8+9 → 7 | Criação fria, checkpoint quente, paredes em partes, grades isoladas, retorno de cortes, raio, quique zero, callbacks e CCD. Comparar custo por passo e repetir em conjunto |
| 2 · código | 4 reduzido | Repetir B e C, formatos anteriores, formato 9 automático e modos forçados, bytes e leitura, casos recusados, geometria e pistas soltas em janela |
| 3 · editor | 11 → 22 → 14 → 18 → 21 | Conexões, lados, botões, replay de edição, avisos, ponteiro, arrasto e Abrir → Testar → Voltar. Revalidar 11+22 e o cache após edição |
| 4 · câmera e desenho | 20 → 13 | Mesma câmera e mesmos pixels em gestos e cortes, atlas, cartões, ida e volta da arena, referências frias e quentes. Medir custo e descarte |
| 5 · Testar | 16 → 17 → 19 | Integrar explicitamente com 14. Carga lenta, falhas e recuperação, primeiro quadro, bandeiras, uma montagem por abertura, recuo do Worker, fila e prazo, saída durante carga, reentrada, memória e retenção dos novos canvases |
| 6 · R7c | integrada e página | Repetir os dois motores, Recomeçar, F73 com arena, R5, seis cortes, checkpoints e arrasto. Conferir também links e identidade da versão. Nenhuma promoção decorre só desta triagem |

## Reprodução

Node 26.15.0 e Python 3.14. Execute a partir da raiz desta auditoria em uma unidade de medição, seguindo as regras de carga. Use uma pasta temporária vazia em `t` e o diretório absoluto da subpasta bancada de `992da96` em `b`. Os controles reutilizam os geradores das auditorias F107 e F108 pelos SHAs. Os comandos de gravação de física estão em [v296.md](https://github.com/raiomarco/gude-gude-editor/blob/992da96/bancada/v296.md).

```bash
set -eu
r="$PWD/bancada/r7a/roteiros"
bash "$r/extrair.sh" "${t:?diretório temporário absoluto}"
python3 "$r/mesclas.py" "$t/merges" > "$t/mesclas.tsv"
bash "$r/sondas.sh" "$t/merges" "${b:?diretório absoluto da bancada}"
node "$r/limites.mjs" "$t" "$b"
for ref in "$t"/bancada295/bancada/referencia-b340a53*.json; do
  node "$t/bancada295/bancada/conferir.mjs" comparar "$t/base" "$ref"
done
for ref in "$b"/referencia-d4de034*.json; do
  node "$b/conferir.mjs" comparar "$t/base" "$ref"
done
node "$t/codigos.mjs" "$t"
for lado in pr codificar; do node "$t/ligacao.mjs" "$t" "$lado"; done
taskset -c 18,19 node "$r/medir.mjs" "$t" > "$t/tempos.jsonl"
node "$r/resumir.mjs" "$t/tempos.jsonl"
taskset -c 18,19 node "$r/geometria.mjs" "$t" > "$t/geometria.jsonl"
```
