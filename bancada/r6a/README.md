# R6a · Preparação da v2.95

Base do Felps `b340a533a79563364de8735aaa85bf66395daf67` (11/12/2026, 19h31). A bancada reaplica os quatro commits de `origin/bancada-2.9` sobre esta base e registra as referências da v2.95. A árvore publicada em `bancada-2.95` tem os mesmos arquivos de produto de `b340a53`. Os ensaios de sobreposição usam cópias temporárias dos resultados de `git merge-tree`. As decisões abaixo são para a R6b.

## Referências de física

O A/A repetiu **44/44 casos da bateria anterior + 6/6 sondas novas**. A bateria mantém a semente, a duração e o intervalo de resumo da v2.9. São 8 casos oficiais, 9 extras, 10 de estresse, 16 com queda e 1 com botão e porta. O conferidor inclui o estado de cada colisor nas paredes segmentadas e continua lendo as referências anteriores quando a peça tem um único colisor. Entre as duas versões, 18 das 44 assinaturas finais antigas coincidem. A assinatura final e os resumos por passo têm coberturas diferentes. [Saídas do A/A](referencias-aa.txt) · [Conferidor](../conferir.mjs)

| Sonda | v2.9 `a174470` | v2.95 `b340a53` |
| --- | --- | --- |
| `bumper-espelho`, `jogo: "2.95"` | No passo 1, mantém `vx = +11,98176 m/s` e empurra de lado | No passo 1, reflete para `vx = −13,69298 m/s` e produz componente radial de saída `+13,92303 m/s` |
| `bumper-lado`, `jogo: "2.9"` | `vx = 11,98176 m/s` e `vy = 14 m/s` | Mesma velocidade após o contato |
| `portal-s`, `jogo: "2.95"` | 136,5 px da junta à linha azul | 710 px (640 px do S + 70 px), de 800 para 160 px de largura. A bola atravessa do azul 3 ao rosa 4 no passo 6 em ambas |
| `portal-legado`, `jogo: "2.9"` | 136,5 px até a linha azul | Mesma medida e mesma travessia |
| `parede-em-pedacos` | Uma cápsula na parede de 900 px. A queda desliga a cápsula | Três cápsulas sob o mesmo índice lógico. A queda desliga as três |
| `ccd-rapidas` | CCD ativo em todas a 8, 16 e 24 m/s | CCD ativo só em 24 m/s. Trocar as velocidades troca qual corpo fica com CCD no passo seguinte |

As observações específicas discriminam quatro casos e confirmam compatibilidade nos dois legados. Os resumos estruturais dos legados também divergem da v2.9, pois as pistas têm paredes longas e cada colisor entra no resumo. [Sondas v2.95](../referencia-b340a53-v295.json) · [Sondas v2.9](sondas-a174470.json) · [A/A](sondas-aa.txt) · [A/B](sondas-ab.txt)

## F95 · Largada de checkpoint

**O gargalo persiste.** Na v2.95, recriar o mundo em checkpoint levou **5,67 s** em Node, dos quais **5,45 s** em `montarCelulas` (96%). A v2.9 mediu **7,00 s** no mesmo ensaio. O A/A da v2.95 foi **119 ms** no total. A grade tem 8.645.175 células e 41,2 MiB de vetores. As 30 posições iniciais foram idênticas em todos os braços.

A v2.95 mantém uma grade densa de 15 px em `montarCelulas`, reconstruída sincronicamente por `criarMundo` a cada Recomeçar. O acesso por índice em `dentroDoPoligono` reduz um trecho do custo. As cápsulas em pedaços e o CCD seletivo atuam nos colisores e no passo. A F95 anterior mediu navegador com CPU 4×, pelo fluxo do clique ao primeiro quadro. Esta R6a mede em Node a consulta das posições, a recriação do mundo e 30 bolinhas no mesmo ponto da Maratona, na terceira bandeira da F95. [F95](https://github.com/raiomarco/gude-gude-editor/blob/5ff1b37/bancada/f95-checkpoint-v29/README.md) · [Tomadas Node](evidencias/checkpoint.jsonl)

## Sobreposição

`PR vivo → porte` indica o conflito com a base nova primeiro na ref publicada do PR e depois na ref v2.9 indicada. Os tempos são medianas das tomadas quentes. O A/A mede a diferença absoluta entre duas cópias da base. Os microbenchmarks verificam o estado relevante de cada operação. Os ensaios do passo usam 1.000 bolinhas e cinco blocos de 100 passos após o aquecimento. Para desenho, o raster em software do Node mede o cache de miniatura. No Worker, o Node mede a CPU da thread principal e a latência por passo sem desenho. A prova visual da R6b usa a janela, RTX e software, DPR 1 e 2, câmera efetiva e seis cortes em 2 e 9 ms com e sem Worker. [Árvores](evidencias/arvores.tsv) · [Conflitos](evidencias/merge-tree.txt) · [Resumo dos pares](evidencias/medianas.jsonl) · [Sondas nas candidatas](evidencias/sondas-candidatas.txt)

| PR ou candidato | A v2.95 já cobre? | Resultado em Node sobre a v2.95 | Conflito e resolução para a R6b |
| --- | --- | --- | --- |
| 4 · `v29/codificar` | Parcialmente no objetivo de gerar códigos melhores. Formato 9 acrescenta ordens e compactação. O PR corta comparações repetidas em `ordemDosBlocos` | 826 → 77,7 ms em 200 peças, redução pareada de 90,3%, A/A 2,6%, 4/4 pares acima do A/A. Código idêntico | Limpo nas duas refs. Conferir bytes em modo automático e nos formatos antigos e forçados, incluindo versão e ordem de peças que se tocam |
| 5 · `v29/portais` | Parcial. `portalDaBolinha` extrai a varredura, lê posições uma vez e rejeita pela caixa. A grade do PR evita percorrer portais distantes | Com 1 portal, sem ganho. Com 33, redução pareada de 3,2% (A/A 1,4%), 2/4 pares acima do seu A/A. Mesmas assinaturas e travessias | Ambas conflitam no laço em `fisica.js`. Somar a lista da célula ao helper novo, com a ordem original, a volta à lista inteira quando o segmento cruza célula, o fundo do portal e as guardas de queda |
| 7 · `v29/leituras-rapier` | Parcial. O CCD novo usa a leitura do pulo e há menos alocação no caminho dos portais. Os getters Rapier continuam a alocar vetores | Tempo por passo −24,9% na Maratona (A/A 3,8%, 5/5) e −9,5% na Tudo Caro (A/A 2,7%, 4/5). Assinaturas iguais nas duas | Ambas conflitam em `passo`, CCD e portal. Manter o limiar de 16 m/s e o helper novo. Encaixar `velocidadeEm`/`posicaoEm` e preservar a vida útil dos vetores reutilizados |
| 8 · `v29/grade-fina` | Continua aplicável. As cápsulas segmentadas são do Rapier. A grade de 15 px continua densa | 5,67 s → 516 ms no checkpoint, −90,9% (A/A 2,6%, 3/3). Frio, 4,61 s → 416 ms. Grade de 41,2 → 6,54 MiB | Limpo nas duas refs. Conferir primeira criação, contornos, pisos e recálculo de células após cortes. Aplicar antes do preparo do PR 9 |
| 9 · `v29/preparar-pista` | Continua aplicável. A v2.95 recria as grades mesmo com a mesma montagem | 5,67 s → 93 ms no checkpoint quente, −98,0% (A/A 2,6%, 3/3). Frio, 4,61 s → 4,56 s no único par de aquecimento | Ambas conflitam em `criarMundo` e `derrubarBlocos`. Guardar as grades e descritores puros. Criar as cápsulas na ordem da v2.95, manter um índice por parede, calcular `reboteDoBumper` por mundo e preservar a cópia antes de editar as grades na primeira queda |
| 13 · `v29/desenho-cache` | Parcial no Simples, desde a v2.7. A v2.95 corrige a miniatura e o desenho de portal/queda. Texturas, atlas e miniaturas quentes continuam oportunidades | Miniatura quente da Maratona, 61,45 → 0,11 ms (A/A 7,5%, 5/5). RGBA igual no raster Node | PR vivo conflita em `desenho.js`, porte limpo. Usar a miniatura da v2.95 e pôr `jogo` na chave dos cartões. A mesma lista de blocos muda de geometria quando muda a versão do portal |
| 17 · `v29/worker-testar-a4` | Continua aplicável. O Testar da v2.95 executa a física na thread principal | Na Maratona com 1.000 bolinhas, CPU da thread principal por passo 6,92 → 0,123 ms (A/A 7,0%, 5/5). Passo esperado 7,05 → 7,31 ms, variação pareada de 5,0% frente a A/A de 6,4%. Poses iguais | PR vivo conflita em `externo.js`, A4 limpo. Partir de `6b9c0c9`. Preservar o transporte de `pista.jogo`, os estados de voo/portal, a porteira, a fila e os prazos com fallback. Integrar só após o checkpoint e o diagnóstico |
| F91 · `v29/checkpoint-grades` | Continua aplicável. A busca de vagas ainda percorre pisos e paredes | Busca das vagas, 59,36 → 0,18 ms (A/A 14,66 ms, 3/3). O tempo total continuou na faixa de segundos em todos os pares. Posições iguais | Limpo isolado. Cruza `externo.js` com Worker, reuso e ciclo. Usar as grades grossas prontas, com o caminho direto quando a faixa de rampa não cobre a folga ou falta grade. Manter na integração, depois dos PRs 8 e 9 |
| F92b · `v29/avisos-indice-2` | Continua aplicável. A mudança em `fisica.js` não indexa os pisos do editor para avisos de canhões | 16 canhões, 41,0 → 25,3 ms, −35,0% (A/A 21,8%, 4/5). 198 canhões, 2.590 → 143 ms, −94,5% (A/A 4,5%, 5/5). Avisos iguais | Limpo isolado. Manter a guarda de 4 canhões e 48 pisos, a ordem dos candidatos e a busca direta para caixas grandes. Revalidar junto à montagem e ao reuso do editor |
| F90b · `v29/testar-ciclo-2` | Continua aplicável. As correções do desenho não liberam as superfícies ao sair do Testar | A/A reteve 665.600 px nas três superfícies da sonda após Voltar. A candidata zerou as três em 5/5 pares e soltou pista, definição e desenho | Limpo isolado. Depois de reuso, diagnóstico e Worker, resolver `externo.js` preservando cancelamento de RAF e carga tardia, recuperação do Worker e liberação das camadas, inclusive atlas se o PR 13 entrar |
| `otimizado-2.9` · `ad3970f` | Parcial. Sobrepõe a troca de desestruturação por acesso indexado e parte do custo do portal. Preserva oportunidades de grade esparsa, preparo, snapshots, índice de avisos, montagem e desenho | Checkpoint quente 5,67 s → 31 ms (A/A 119 ms, 3/3), com snapshot do mundo vazio. Passo −23,5% na Maratona e −18,6% na Tudo Caro (A/A 3,8% e 2,7%, 5/5 em ambas). Miniatura quente 61,45 → 0,10 ms (A/A 7,5%, 5/5) | Conflitos em `fisica.js`, `blocos.js` e `editor.js`. Levar `jogo` à geometria acelerada, aos caches e ao aviso de canhões. Conservar CCD, portal e pilha de renderização do Felps. Fazer os snapshots do mundo vazio **e** os marcos de retorno do Worker guardar e religar todos os handles e estados por peça. Os marcos atuais usam `p.colisor.handle` e falham com `p.partes`. A medição desta cópia usa Node síncrono |
| F86/F87 · `1df7bee` e isolamento do bundle | Parcial. A v2.95 reduz lixo e o trabalho do CCD. A ponte em lote modifica o bundle Wasm | Com a ponte completa, passo −26,2% na Maratona e −21,6% na Tudo Caro (A/A 3,8% e 2,7%, 5/5 nas duas). A troca isolada do bundle ficou dentro do A/A, com 0/5 pares acima do A/A nas duas | Conflito no início de `passo`. Preservar a ordem das leituras, giros e impulsos e aplicar o CCD antes dos impulsos. A F87 mantém o spike fora da entrega por p95 no SwiftShader e custo de manutenção |
| F88 · `253584f` | Parcial. A v2.95 já reutiliza leituras dentro do passo. A F88 tenta reutilizar também entre passos | Passo −8,0% na Maratona, 2/5 acima do A/A de 3,8%. Tudo Caro −1,7%, A/A 2,7%. Assinaturas iguais nos recortes do microbenchmark. A sonda de CCD divergiu | Conflitos na inicialização de bolinhas, CCD e portal. A sonda que troca as velocidades falha no segundo passo com a F88, pois o CCD vê a leitura anterior. Qualquer nova tentativa precisa usar velocidade atual ou invalidar a leitura em toda escrita, inclusive nos controles do laboratório |

Os ganhos das linhas acima correspondem a operações diferentes e podem se sobrepor. A otimizada `ad3970f` contém F91, F92 e F93, além dos portes do passo e do raster. F86–F88 são spikes separados. A F93 também antecipa o preparo no Worker ocioso, caminho que pede medição em janela na R6b. [Histórico da F93](https://github.com/raiomarco/gude-gude-editor/blob/560faeb/bancada/f93/README.md) · [F87](https://github.com/raiomarco/gude-gude-editor/blob/c5e01e3/bancada/f87-ponte-fisica/README.md) · [F88](https://github.com/raiomarco/gude-gude-editor/tree/ef8c38b/bancada/f88-fisica-leituras)

## Ordem de rebase proposta

| Ordem | Decisão | Esforço de ajuste e prova dirigida |
| --- | --- | --- |
| 1 | **Manter 8 e aplicar 9 em seguida.** O 8 reduz a abertura fria, e o 9 elimina a grade do caminho quente. Usar a mesma lógica de referência para cada PR isolado e para a combinação | 1–2 h para 8 e 2–4 h para 9 |
| 2 | **Manter 4 e 10.** São independentes e combinam limpo. Dar ao 4 casos de código formato 9 e ao 10 um arrasto com portal e transição de largura | 1–2 h para o par |
| 3 | **Propor fechar 5 e manter 7.** O 5 ficou em 2/4 na escala de 33 portais. Guardar o índice para uma prova futura em pista com muitos portais. Medir o 7 isolado após o pacote da grade | 1–2 h para 5 e 1–2 h para 7 |
| 4 | **Manter 11 e 14, seguidos de F92b.** O porte do 11 combina limpo. Preservar no 14 o `jogo` em abrir, testar, salvar, gerar código e na chave da montagem. O índice de avisos pode ser validado isoladamente | 2–4 h para 11 e 14, mais 1–2 h para F92b |
| 5 | **Manter 13.** Atualizar a chave da miniatura por versão e validar com duas pistas de blocos iguais e versões diferentes, além dos fluxos já cobertos | 1–3 h |
| 6 | **Manter 16 e aplicar 17 pelo A4 em seguida.** O porte do 16 combina limpo. Exercitar Recomeçar, falhas, timeout, fallback de Worker e os caminhos com e sem a grade preparada | 1–2 h para 16 e 3–5 h para 17 |
| 7 | **Levar F91 à otimizada e segurar o PR do ciclo até fechar a integração de 13, 14, 16 e 17.** Desdobrar depois a otimizada e a página em frente própria, preservando os cortes e o ciclo | 1–2 h para F91, 2–4 h para F90b e 4–8 h para a integração |
| — | **Propor fechar 3 e 12.** As versões corrigidas ficaram dentro do A/A na F45, e a v2.95 mudou a composição das quedas. A recomendação anterior de encerrar 6 e 15 segue para os itens que ainda estiverem abertos | Revisão final de estado e texto pela liderança |

Estimativa de **13–26 horas de trabalho técnico** para os PRs existentes e decisões de triagem, somadas sob a regra de uma unidade pesada por vez. A fila da bateria visual e a promoção da otimizada são adicionais. Reservar a F73 para a integração e usar as provas de 44 + 6 casos e a matriz visual da bancada nos portes. [Histórico da R5](../rodada-v2.9/README.md) · [Experimentos da bancada](https://github.com/raiomarco/gude-gude-editor/blob/bancada/bancada/experimentos.md)

## Reprodução

Em surge, com Node 26.15.0, os ensaios foram serializados sob `flock` e executados por unidade `systemd --user`. A medição Node usou CPUs 18–19 e `@napi-rs/canvas` 1.2.1 nos três ensaios com DOM/Canvas. O gravador de referências é `bancada/conferir.mjs`. Os roteiros auxiliares estão em [roteiros/](roteiros/). O primeiro par dos microbenchmarks é aquecimento e fica nas saídas brutas. O roteiro de resolução registra os ajustes nas cópias temporárias. As comparações de código, linhas de conflito, SHA e árvore estão nas evidências.

```bash
bash bancada/r6a/roteiros/extrair.sh
python3 bancada/r6a/roteiros/resolver.py /tmp/gude-r6a-trabalho
npm install --prefix /tmp/gude-r6a-trabalho --cache /tmp/gude-r6a-trabalho/npm-cache --no-audit --no-fund @napi-rs/canvas@1.2.1
systemd-run --user --unit=gude-r6a-reproducao --collect bash "$PWD/bancada/r6a/roteiros/reproduzir.sh" "$PWD"
# Depois que a unidade terminar:
node bancada/r6a/roteiros/resumir.mjs /tmp/gude-r6a-trabalho
```
