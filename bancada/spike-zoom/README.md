# Pirâmide da pista no Testar 3D

## Spike 3 · separar a rampa do restante do ladrilho

O Worker calcula a pirâmide, a sombra externa e as rampas dos ladrilhos. O Canvas principal compõe até um ladrilho nativo por quadro de recuperação, usando a rampa que já chegou. A fila dá preferência à área prevista durante o zoom e à área visível na pausa. No DPR 2, o pan usa um quadro em 1× CSS enquanto a câmera se move. O zoom conserva a regra de 0,65× CSS do spike 2 quando as bolinhas aparecem grandes.

| Buraco | Ideias ensaiadas |
| --- | --- |
| Resíduo parado | Usar o contexto Canvas padrão da v2.7. Comparar limpeza, reset e repintura para localizar a dependência do histórico. Comparar transferência de camadas separadas e composição na thread principal. |
| Volta à nitidez e entrada no 3D | Limitar a um ladrilho síncrono por quadro. Preparar o desenho em etapas. Tirar sombra externa e rasterização da rampa do quadro e deixar a composição local. |
| Pan DPR 2 | Desviar da fila do Worker no pan e manter 2×. Limitar só o pan em movimento a 1× CSS. Adiar a montagem nativa durante o gesto. |

### O que mudou entre os ensaios

- **Histórico do Canvas.** Só trocar o contexto para o padrão da v2.7 manteve 0,188% de diferença com o zoom aberto e 0,189% após a pinça na Maratona DPR 2. O histórico registrou o redesenho dos dois ladrilhos afetados em telas recicladas na v2.7 e em telas novas no spike. Na sonda, repintar o ladrilho após `clearRect` reproduziu os hashes reciclados da v2.7. `reset()` e reatribuir a largura retomaram os hashes de tela nova. Um preenchimento isolado com a textura antes de limpar também manteve os hashes de tela nova.
- **Rasterização fora do quadro.** Fazer um ladrilho local por quadro baixou o pico de pausa na Longa DPR 2 de 130,9 para 91,7 ms e manteve 403,9 ms na entrada do 3D. Colocar as duas sombras e a rampa no Worker levou o maior intervalo da abertura a 87,1 ms em outro ensaio. A sombra interna perdeu a paridade de hash, então voltou ao Canvas principal. A sombra externa do Worker manteve o hash da v2.7.
- **Rampa.** Transferir o `ImageBitmap` da rampa ou transferir RGBA para copiar com `putImageData` deu aproximadamente a mesma diferença na Maratona DPR 2. Em resolução nominal, o zoom aberto ficou em cerca de 1,13% de pixels diferentes. Tirar a plataforma inteira zerou a diferença nas duas poses de diagnóstico. A renderização local de ladrilhos novos recuperou os hashes de referência de tela nova. A versão medida conserva o bitmap pela transferência direta.
- **Pan.** Manter o pan em 2× e trocar a fila do Worker pela pintura local trouxe a Maratona DPR 2 de 86,9 para 63,7 ms de pico. A redução para 1× CSS e o adiamento da montagem nativa durante o gesto diminuíram o pico e o p95 nas duas pistas em DPR 2.

### Tempos, montagem e memória

Uma passada por combinação, com 1.000 bolinhas, viewport CSS de 1.280 × 720, sem queda e roteiros F25. Os controles v2.7 (`0741412`) e Spike 2 (`97401ea`) alternaram a ordem. O Spike 3 rodou numa passada posterior na mesma máquina. Chromium 157 com ANGLE/Vulkan e RTX 4090 Laptop. A bancada conferiu a afinidade 16–17 do navegador e da GPU, o limite de 4 GiB do escopo e as poses e passos iguais. Node na CPU 18.

Pico e p95 em ms medem desenho síncrono nos quadros intermediários dos gestos. O pico nas pausas inclui as duas pausas internas do zoom, a pausa interna da pinça e os 32 quadros após o último evento. Intervalos de RAF incluem física, compositor e a espera entre chamadas Playwright.

| Pista | DPR | Gesto | v2.7 pico / p95 | Spike 2 pico / p95 | Spike 3 pico / p95 | Pico nas pausas v2.7 → S2 → S3 |
| --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Pan | 18,4 / 17,8 | 15,9 / 15,2 | 15,4 / 15,2 | 16,6 → 13,8 → 14,5 |
| Maratona | 1 | Zoom | 193,4 / 62,2 | 21,4 / 18,4 | 25,5 / 17,7 | 28,3 → 127,2 → 40,6 |
| Maratona | 1 | Pinça | 136,5 / 115,2 | 20,6 / 12,0 | 16,8 / 12,7 | 63,5 → 41,1 → 19,0 |
| Maratona | 2 | Pan | 58,8 / 54,6 | 86,9 / 64,7 | 42,0 / 27,7 | 41,4 → 53,3 → 38,4 |
| Maratona | 2 | Zoom | 205,0 / 160,4 | 42,9 / 32,6 | 56,4 / 32,7 | 75,1 → 123,3 → 34,5 |
| Maratona | 2 | Pinça | 143,7 / 78,7 | 20,4 / 20,3 | 23,7 / 19,3 | 66,0 → 31,8 → 26,9 |
| Longa | 1 | Pan | 21,4 / 13,2 | 13,1 / 12,0 | 34,3 / 17,0 | 12,5 → 18,9 → 13,7 |
| Longa | 1 | Zoom | 138,1 / 88,2 | 31,6 / 26,4 | 35,1 / 25,9 | 20,4 → 64,6 → 57,3 |
| Longa | 1 | Pinça | 139,2 / 112,8 | 8,0 / 8,0 | 10,1 / 9,9 | 31,3 → 29,2 → 10,6 |
| Longa | 2 | Pan | 93,6 / 58,9 | 53,2 / 48,9 | 40,8 / 26,2 | 51,0 → 58,7 → 37,5 |
| Longa | 2 | Zoom | 413,2 / 221,6 | 36,5 / 33,7 | 35,9 / 33,9 | 99,7 → 130,9 → 51,0 |
| Longa | 2 | Pinça | 87,7 / 73,6 | 19,2 / 17,9 | 21,1 / 19,8 | 36,1 → 24,7 → 21,5 |

**Volta à resolução nominal após o último evento**, no Spike 3. Cada célula mostra o primeiro quadro completo e a soma dos intervalos RAF até ele em ms.

| Pista | DPR | Pan | Zoom | Pinça |
| --- | --- | --- | --- | --- |
| Maratona | 1 | 1 / 50,1 | 2 / 100,0 | 8 / 266,6 |
| Maratona | 2 | 25 / 1466,6 | 11 / 549,9 | 8 / 433,2 |
| Longa | 1 | 1 / 33,4 | 2 / 100,0 | 8 / 183,3 |
| Longa | 2 | >32 quadros | 16 / 966,6 | 8 / 316,6 |

**Montagem e memória**

| Pista | DPR | Montar pirâmide S2 → S3 (ms) | Sombra externa S3 (ms desde início) | Cache extra S2 → S3 (MiB, máximo observado) | Escopo no zoom perto v2.7 → S2 → S3 (MiB) |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | 183,2 → 290,5 | 572,2 | 49,5 → 17,5 | 678 → 803 → 660 |
| Maratona | 2 | 169,1 → 168,8 | 413,5 | 61,9 → 13,4 | 778 → 737 → 713 |
| Longa | 1 | 496,8 → 412,3 | 696,1 | 49,5 → 24,8 | 625 → 739 → 618 |
| Longa | 2 | 422,7 → 415,6 | 711,4 | 64,0 → 21,7 | 733 → 810 → 678 |

A pirâmide preserva os mesmos três níveis e o mesmo volume RGBA do Spike 2, 2,4 MiB na Maratona e 4,0 MiB na Longa. A v2.7 monta ladrilhos sob demanda. A memória do escopo inclui todos os processos do Chromium. O `nvidia-smi pmon` registrou 16 MiB nas amostras do processo GPU nos três lados. A sombra externa substitui a camada correspondente do Canvas principal.

### Primeira troca para 3D na Longa DPR 2

| Versão | Maior intervalo na abertura (ms) | Intervalo do primeiro quadro 3D (ms) | Clique até o primeiro 3D (ms) | Clique até a plataforma em resolução nominal (ms) |
| --- | --- | --- | --- | --- |
| v2.7 | 994,1 | 994,1 | 994,1 | — |
| Spike 2 | 439,3 | 439,3 | 1.235,5 | 2.774,0 |
| Spike 3 | 238,5 | 88,0 | 1.497,8 | 3.113,2 |

O Spike 3 distribui o trabalho do primeiro quadro 3D e leva mais tempo para exibir a plataforma completa em resolução nominal. O maior intervalo acontece ainda no preparo em 2D. No teste de interface, voltar ao 2D liberou o desenho nos dois spikes. Esc fechou o Testar nas três versões.

Ao preparar o Canvas principal ao mesmo tempo que o Worker, a montagem da Maratona chegou a 1.692–1.724 ms. Preparar o Canvas primeiro trouxe a montagem para 177–208 ms no ensaio isolado. A matriz usa a ordem sequencial adotada no código final.

### Pixels com a mesma pose e o mesmo passo

Cada célula é a fração da tela com pelo menos um canal RGBA diferente. As pausas das capturas duram 96 quadros para dar tempo à fila de rampas. A captura passa por uma segunda superfície. Todos os 16 quadros parados do Spike 3 já desenhavam a plataforma em resolução nominal. Nesse roteiro com pausa mais longa, o Spike 2 foi idêntico à v2.7 em 13 de 16 quadros parados, com até 2 níveis por canal. O Spike 3 foi idêntico à v2.7 em 2 de 16, com máximo de 2,696% da tela e de 11/14/20/0 níveis em R/G/B/A no conjunto. O maior percentual veio da pinça parada na Longa DPR 1.

| Pista | DPR | Referência | Pan durante | Pan parado | Zoom meio | Zoom perto | Zoom parado aberto | Zoom parado perto | Pinça durante | Pinça parada |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | v2.7 | 0,160% | 0,120% | 20,172% | 49,565% | 1,740% | 0,047% | 12,343% | 1,728% |
| Maratona | 1 | Spike 2 | 0,160% | 0,120% | 0% | 0% | 1,740% | 0,047% | 0% | 1,728% |
| Maratona | 2 | v2.7 | 53,957% | 0,074% | 20,130% | 46,842% | 1,072% | 2,215% | 12,360% | 1,168% |
| Maratona | 2 | Spike 2 | 42,503% | 0,074% | 0% | 0% | 1,013% | 0,024% | 0% | 1,039% |
| Longa | 1 | v2.7 | 23,851% | 0,040% | 24,044% | 23,033% | 2,689% | 0% | 23,299% | 2,696% |
| Longa | 1 | Spike 2 | 23,851% | 0,040% | 0% | 0% | 2,689% | 0% | 0% | 2,696% |
| Longa | 2 | v2.7 | 47,692% | 0,029% | 23,947% | 23,589% | 0,439% | 0% | 23,411% | 0,434% |
| Longa | 2 | Spike 2 | 47,692% | 0,029% | 0% | 0% | 0,439% | 0% | 0% | 0,434% |

### Decisão do spike

O pan em DPR 2 recuperou tempo de quadro em relação às duas referências desta bancada. Na Longa DPR 1, o pico do pan passou de 13,1 para 34,3 ms em relação ao Spike 2. Na Maratona DPR 2, o pico no meio do zoom passou de 42,9 para 56,4 ms, com p95 praticamente igual. Os picos de retorno e abertura caíram. A fila prolonga a prévia depois do último evento, sobretudo no pan em DPR 2.

A paridade parada piorou. O Spike 3 fica como experimento local. Para virar proposta, o próximo ensaio é dividir a rasterização nativa da rampa em pequenos lotes e conferir a composição com os hashes da v2.7. No zoom, na pinça e no pan em DPR 2, a prévia pode ficar ampliada durante o gesto e no começo da pausa. A prévia da plataforma também pode aparecer no pan em DPR 1 quando faltam ladrilhos. Em resolução nominal, as diferenças de rampa continuam presentes.

Dados em [tempos e memória](tempos-spike3.jsonl.gz), [poses e capturas](pixels-spike3.jsonl.gz), [diferenças e hashes RGBA](diferencas-spike3.jsonl.gz), [abertura 3D](abertura-spike3.jsonl.gz) e [ensaios de diagnóstico](diagnostico-spike3.jsonl.gz).

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh --base 0741412 --anterior 97401ea --repeticoes 1 --memoria > tempos.jsonl
python3 bancada/spike-zoom/resumir.py tempos.jsonl
mkdir -p capturas
bancada/spike-zoom/carga.sh --base 0741412 --anterior 97401ea --repeticoes 1 --pausa-pixels 96 --imagens capturas > pixels.jsonl
python3 bancada/spike-zoom/resumir.py pixels.jsonl capturas --jsonl diferencas.jsonl
bancada/spike-zoom/carga.sh --base 0741412 --anterior 97401ea --pistas longa --dpr 2 --repeticoes 1 --abertura --perfil > abertura.jsonl
```

## Spike 2 · aproximação e volta à resolução nativa

O perfil da Longa em DPR 2 colocou o pior quadro da aproximação do Spike 1 em 135,9 ms. Desenhar as bolinhas e seus efeitos custou 103,2 ms, copiar a pirâmide custou 27,3 ms e montar o atlas custou 4,8 ms. O quadro não gerou ladrilhos. Antecipar só a plataforma deixaria a maior parte do custo no mesmo lugar.

No Spike 2, a plataforma tem uma pirâmide mais leve, montada no Worker. O nível mais alto tem metade da resolução por eixo do Spike 1. A prévia abre mão das sombras internas e da rampa das paredes. O Worker recebe no máximo uma solicitação de ladrilho por vez. A fila leva em conta a área visível e a posição estimada dois quadros à frente, com uma cota por quadro durante o gesto. Nessa fase, os ladrilhos prontos podem substituir a pirâmide. Durante o zoom, a partir de 8 px de diâmetro por bolinha, o quadro é desenhado em 65% da resolução CSS e ampliado. O pan mantém a resolução nativa para as bolinhas. Enquanto a pirâmide é montada, o Testar já desenha em 2D.

Após 120 ms de câmera parada, o desenho volta à resolução nativa e monta os ladrilhos no Canvas principal. O Worker pinta na escala nominal, mas uma prova por ladrilho encontrou até 18 níveis de diferença. Por isso os bitmaps do Worker só entram no caminho aproximado. O atlas nativo conserva o histórico de tamanhos do renderer, com rasterização adiada durante a aproximação.

### Origem do resíduo

Na Maratona DPR 2, trocar de tela para a captura preservou o resíduo. Retirar a plataforma zerou a diferença. Os hashes da textura do piso, da sombra interna, do cenário e da sombra externa coincidiram. Na abertura, as duas versões copiaram os mesmos 15 ladrilhos na mesma escala. Dois diferiram. O primeiro estágio que mudou o hash foi a pintura do material do piso. Pintar esses dois ladrilhos num Canvas novo produziu o mesmo hash nas duas versões. Pintá-los num Canvas que já havia pintado naquela escala reproduziu os hashes divergentes da base. Para os dois ladrilhos próximos inspecionados, reutilizar o Canvas após pintar à escala de 1/32 reproduziu os hashes da base. A diferença depende do histórico de reutilização do Canvas. A paridade com o histórico de rasterização do renderer original segue como critério de promoção do spike.

### Provas do Spike 2

Os tempos usam 1.000 bolinhas, viewport de 1.280 × 720, DPR 1 e 2 e os gestos F25. Chromium 157 com canvas acelerado, ANGLE/Vulkan e RTX 4090 Laptop. A bancada verificou o limite de 4 GiB e a afinidade 16–17 em `/proc` para o processo do navegador e da GPU. O Node fica na CPU 18. Pico e p95 abaixo medem o tempo síncrono de desenho entre os quadros intermediários de cada trecho. O intervalo real entre RAFs e as pausas depois do gesto ficam nos dados brutos. As capturas com o relógio lógico comparam quadros com a mesma pose e o mesmo passo de física. O PNG sai de uma segunda superfície, para que a leitura dos pixels não altere o Canvas do Testar.

A rodada abaixo usa uma tomada por combinação, com o controle do Spike 1 e a versão final do Spike 2 em passadas sucessivas. Na aproximação da Longa em DPR 2, o pico caiu de **133,8 para 38,3 ms** e o p95 de **112,8 para 34,6 ms**. Ao afastar, o pico caiu de 121,8 para 32,5 ms. O retorno à imagem nativa ainda teve um pico de 131,8 ms nas pausas dessa pista. O pan em DPR 2 ficou mais caro nas duas pistas.

| Pista | DPR | Gesto | Spike 1 pico / p95 (ms) | Spike 2 pico / p95 (ms) | Pico nas pausas (ms) |
| --- | ---: | --- | ---: | ---: | ---: |
| Maratona | 1 | Pan | 15,7 / 14,5 | 16,9 / 15,7 | 14,0 → 20,0 |
| Maratona | 1 | Zoom | 21,9 / 15,5 | 21,1 / 16,8 | 15,2 → 123,2 |
| Maratona | 1 | Pinça | 13,0 / 9,4 | 16,5 / 9,6 | 36,3 → 30,1 |
| Maratona | 2 | Pan | 45,3 / 38,9 | 78,4 / 59,1 | 49,4 → 44,6 |
| Maratona | 2 | Zoom | 43,2 / 40,5 | 37,2 / 31,7 | 54,6 → 128,8 |
| Maratona | 2 | Pinça | 23,1 / 22,2 | 26,1 / 20,8 | 34,5 → 42,8 |
| Longa | 1 | Pan | 14,4 / 14,4 | 16,4 / 15,9 | 19,6 → 19,6 |
| Longa | 1 | Zoom | 66,5 / 38,4 | 31,7 / 27,5 | 18,1 → 63,0 |
| Longa | 1 | Pinça | 9,9 / 9,1 | 8,2 / 7,8 | 29,5 → 27,0 |
| Longa | 2 | Pan | 40,4 / 36,8 | 66,2 / 48,9 | 62,7 → 55,9 |
| Longa | 2 | Zoom | 133,8 / 112,8 | 38,3 / 33,9 | 130,6 → 131,8 |
| Longa | 2 | Pinça | 19,1 / 18,4 | 18,8 / 18,6 | 31,4 → 24,4 |

| Pista | Montagem em DPR 1 / 2, Spike 1 → Spike 2 (ms) | Pirâmide RGBA, Spike 1 → Spike 2 | Memória do escopo durante o zoom próximo, Spike 1 → Spike 2 |
| --- | --- | --- | --- |
| Maratona | 1.685 → 180 / 2.036 → 188 | 9,6 → 2,4 MiB | 586 → 772 MiB (DPR 1) · 624 → 739 MiB (DPR 2) |
| Longa | 1.425 → 419 / 1.437 → 425 | 15,8 → 4,0 MiB | 619 → 729 MiB (DPR 1) · 669 → 802 MiB (DPR 2) |

Além dos níveis da pirâmide, o cache do Worker reteve de 49,5 a 64,0 MiB de bitmaps durante o zoom. A amostragem de VRAM por processo registrou 16 MiB nos dois lados, sem detectar aumento. A memória do escopo contabiliza todo o Chromium, incluindo o processo da GPU. A medição da montagem acima antecede os gestos da bancada.

Na interface do Testar, com a Longa em DPR 2, do clique em 3D até receber a pirâmide foram 3,27 s no Spike 1 e 0,73 s no Spike 2. O maior intervalo de RAF enquanto aguardava caiu de 1.033 para 66,7 ms. Depois de receber a pirâmide, a primeira transição para o desenho nativo ainda teve um intervalo de 399,9 ms. Voltar ao 2D liberou o desenho, e Esc fechou o Testar nas duas tomadas.

| Pista | DPR | Zoom no meio | Zoom perto | Parada aberta | Parada perto | Pinça durante | Pinça parada | Pan durante | Pan parado |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 1 | 18,075% | 23,601% | 0% | 0% | 12,337% | 0% | 0% | 0% |
| Maratona | 2 | 18,060% | 22,231% | 0,188% | 0% | 12,379% | 0,189% | 27,695% | 0% |
| Longa | 1 | 23,094% | 23,466% | 0% | 0% | 23,299% | 0% | 0% | 0% |
| Longa | 2 | 22,977% | 23,640% | 0% | 0% | 23,411% | 0% | 0,087% | 0% |

Contra a v2.7 original (`0741412`), **14 de 16 capturas paradas ficaram idênticas**. Nas duas restantes, a pilha já usava os ladrilhos nativos. O máximo foi de 1/2/1/0 em R/G/B/A. O percentual usa todos os pixels da tela, contando qualquer diferença de canal.

O resultado ainda pede uma rodada antes de virar proposta. O próximo passo é tirar a rasterização nativa do caminho síncrono de retorno e fixar o comportamento da textura entre superfícies novas e reutilizadas. A revisão também precisa validar o custo do pan e reduzir a retenção de bitmaps na aproximação.

Dados em [tempos](tempos-spike2.jsonl.gz), [capturas e poses](pixels-spike2.jsonl.gz), [diferenças e hashes RGBA](diferencas-spike2.jsonl.gz), [diagnóstico](diagnostico-spike2.jsonl.gz) e [abertura pela interface](abertura-spike2.jsonl.gz).

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh --base afea99d --repeticoes 1 --memoria --lados base > controle-spike2.jsonl
bancada/spike-zoom/carga.sh --base afea99d --repeticoes 1 --memoria --lados spike > candidato-spike2.jsonl
cat controle-spike2.jsonl candidato-spike2.jsonl > tempos-spike2.jsonl
python3 bancada/spike-zoom/resumir.py tempos-spike2.jsonl
mkdir -p capturas-spike2
bancada/spike-zoom/carga.sh --base 0741412 --repeticoes 1 --imagens capturas-spike2 > pixels-spike2.jsonl
python3 bancada/spike-zoom/resumir.py pixels-spike2.jsonl capturas-spike2
```

Para localizar a diferença dentro do ladrilho, use `--pistas cima4 --dpr 2 --roteiros zoom --repeticoes 1 --imagens capturas-spike2 --diagnostico --rastro` com a base padrão `40fba21`. Para reproduzir só a prova da superfície reutilizada, use `--pistas cima4 --dpr 2 --repeticoes 1 --lados spike --sonda`. As opções `--perfil` e `--abertura` medem, respectivamente, as partes do renderer e a transição do Testar para 3D.

## Spike 1 · registro histórico

Spike local de 04/12/2026 sobre `otimizado-2.7` (`40fba21`). A v2.5 já guardava ladrilhos de longe no carregamento do modo M (`MAXIMO_GUARDADO`), mecanismo mantido na v2.7. O spike reaproveita o pintor da plataforma num Worker e guarda três imagens da pista inteira. A maior tem até 4.096 px por eixo e aproximadamente 6 MP. As outras têm metade e um quarto da resolução em cada eixo.

Durante o movimento da câmera, o Testar usa os ladrilhos nítidos se já cobrem a tela. Se faltar algum, copia da pirâmide a região visível, na escala disponível mais próxima que cubra a resolução da tela, ou na maior escala. Após 120 ms sem movimento, o gerador original volta a preencher o cache. A troca para os ladrilhos acontece assim que todos os visíveis estão prontos. Cenário, sombra externa, bolinhas e elementos animados continuam sendo compostos a cada quadro. Até a montagem acabar, ou se o Worker falhar, vale o desenho original.

## Medição

Roteiros da F25 no surge, com 1.000 bolinhas, passo fixo de física e sem queda de blocos. Duas rodadas por combinação, alternando base e spike. Chromium com ANGLE/Vulkan na RTX 4090 Laptop, CPUs 16–17, escopo de 4 GiB e Node na CPU 18. A pirâmide foi montada antes dos gestos. Pico e p95 medem o tempo síncrono do desenho no meio de cada trecho do gesto, como na bancada de câmera. O tempo de entrega dos eventos pelo Playwright entra no intervalo de RAF e fica no JSONL.

| Pista | DPR | Gesto | Base pico / p95 (ms) | Spike pico / p95 (ms) | Pico depois do gesto base → spike (ms) |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Pan | 15,7 / 14,1 | 15,1 / 13,3 | 17,2 → 15,2 |
| Maratona | 1 | Zoom | 158,2 / 54,5 | 25,5 / 17,0 | 19,4 → 14,9 |
| Maratona | 1 | Pinça | 116,3 / 98,1 | 13,0 / 10,0 | 13,4 → 15,7 |
| Maratona | 2 | Pan | 62,8 / 52,5 | 45,9 / 36,1 | 45,3 → 48,8 |
| Maratona | 2 | Zoom | 240,8 / 153,4 | 39,0 / 36,1 | 29,4 → 19,8 |
| Maratona | 2 | Pinça | 141,1 / 75,8 | 20,0 / 19,1 | 23,7 → 24,5 |
| Longa | 1 | Pan | 20,2 / 15,8 | 16,5 / 14,0 | 13,4 → 28,5 |
| Longa | 1 | Zoom | 137,4 / 83,7 | 60,9 / 41,5 | 14,1 → 11,3 |
| Longa | 1 | Pinça | 140,5 / 108,0 | 8,9 / 8,7 | 11,3 → 9,2 |
| Longa | 2 | Pan | 64,6 / 55,7 | 36,0 / 34,8 | 47,7 → 60,5 |
| Longa | 2 | Zoom | 395,8 / 212,0 | 132,6 / 107,7 | 14,3 → 18,0 |
| Longa | 2 | Pinça | 87,5 / 68,4 | 18,4 / 18,2 | 21,1 → 14,0 |

O custo de voltar à imagem nítida aparece também na pausa curta ao terminar de abrir o zoom da Longa em DPR 2. O pico nessa pausa foi de 95,9 → 118,1 ms, antes dos 32 quadros finais da tabela.

| Pista | Níveis em pixels | Bitmaps RGBA | Montagem até receber os bitmaps |
| --- | --- | --- | --- |
| Maratona | 295 × 409, 590 × 817, 1.179 × 1.633 | 10,1 MB (9,64 MiB) | 1,71–1,74 s |
| Longa | 470 × 421, 939 × 842, 1.877 × 1.684 | 16,6 MB (15,83 MiB) | 1,41–1,54 s |

Nas amostras por processo, `nvidia-smi pmon` mostrou 16 MiB de VRAM no processo GPU do Chromium antes da montagem, após a montagem e durante o zoom próximo, tanto na base quanto no spike. A leitura não detectou aumento nessas amostras. A conta dos bitmaps é o volume RGBA retido e o pico das superfícies de trabalho do Worker fica pendente.

O spike reduz os travamentos do fundo ao movimentar a câmera. Na Longa em DPR 2, a curva de custo da aproximação seguiu parecida com a base, mesmo com a pirâmide em uso. A reconstrução do atlas de bolinhas a cada mudança de tamanho é a primeira hipótese para esse custo. Vale perfilar o atlas, antecipar os ladrilhos exatos que vão entrar na tela e colocar a rasterização dos faltantes fora do quadro que os exibe. O formato esticado atual suaviza o gesto ao custo de perder o detalhe de perto.

## Diferença de imagem

A captura roda à parte, com o relógio lógico da F25. Cada par tem a mesma pose e o mesmo passo. A porcentagem usa o quadro todo em resolução nativa e conta qualquer diferença RGBA. As capturas com a câmera parada foram feitas 32 quadros após terminar o roteiro e 40 quadros após voltar à pose próxima.

| Pista | DPR | Aproximação no meio | Aproximação perto | Parada aberta | Parada perto |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | 11,827% · 130/128/125/0 | [5,267% · 143/143/137/0](comparacoes/cima4-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-perto.png) |
| Maratona | 2 | 11,975% · 162/161/155/0 | [5,236% · 143/143/137/0](comparacoes/cima4-2-durante-perto.png) | [0,204% · 1/2/1/0](comparacoes/cima4-2-parado-aberto.png) | [0,111% · 2/2/2/0](comparacoes/cima4-2-parado-perto.png) |
| Longa | 1 | 18,088% · 101/97/93/0 | [13,206% · 125/124/118/0](comparacoes/longa-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-perto.png) |
| Longa | 2 | 18,228% · 111/109/105/0 | [13,018% · 126/124/118/0](comparacoes/longa-2-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-perto.png) |

Cada célula mostra a proporção de pixels diferentes e as diferenças máximas em R/G/B/A (0–255). O Testar já havia retornado aos ladrilhos nítidos nas oito capturas com a câmera parada. Seis ficaram idênticas. Na Maratona em DPR 2 ficou um resíduo de até 2 níveis por canal. O controle da base contra ela mesma em DPR 2 deu 0% nas quatro capturas. A causa da diferença residual do spike continua em aberto.

Dados brutos em [medidas.jsonl.gz](medidas.jsonl.gz), [pixels.jsonl.gz](pixels.jsonl.gz) e [controle A/A](controle.jsonl.gz). A checagem da interface abriu o código da Longa no editor, acionou Testar → 3D, aplicou a roda, observou o retorno aos ladrilhos e conferiu a liberação da pirâmide ao alternar para 2D e sair com Esc.

## Reproduzir

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh > medidas.jsonl
python3 bancada/spike-zoom/resumir.py medidas.jsonl
mkdir -p capturas
bancada/spike-zoom/carga.sh --roteiros zoom --repeticoes 1 --imagens capturas --memoria > pixels.jsonl
python3 bancada/spike-zoom/resumir.py pixels.jsonl capturas comparacoes
```

Para o controle, use `--controle --pistas cima4 --dpr 2` no comando de captura. Os dois lados carregam o mesmo commit da base.
