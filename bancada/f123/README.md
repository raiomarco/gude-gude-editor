# F123 · Sombras do piso antes do primeiro quadro 3D

**Reprovada por imagem.** Na RTX, a base não reproduziu três quadros 3D da Cima4 em 302 tomadas. A igualdade da camada inteira não bastou para garantir a composição. O Worker de sombras também foi descartado, já na comparação da camada em software.

A antecipação na página conseguiu sobrepor parte do desenho à física no Worker. Na página, a montagem síncrona deixa só a janela de carregamento do Rapier. Nessa configuração o clique piorou em média nas duas velocidades. Não promover este commit. A bateria completa de seis cortes, F73 e R5 ficou fora do protótipo.

- Base v2.97 publicada em `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b`.
- Candidata `v297/sombras-antes` em `4161c8005daf54f7a3228f0c0b9a4f2de22f3c48`, filha direta da base. São 85 inserções e 35 exclusões, 56/33 em desenho.js e 29/2 em externo.js.
- A mescla com `7bf25bcb9138860082cd94c5825d9a6ac21dacce` gera a árvore `cd135f43e9e45785cb85df73539efee9db18342f`. Como na F109b, a referência visual dos dois modos é a v2.97 publicada. Para tempo, cada modo tem sua própria base, com ou sem o Worker de física.

## Como funciona

Ao abrir o Testar em 3D ou selecionar 3D durante a carga, a candidata agenda uma tarefa para as paredes e o recorte, depois lotes de oito pedras. Os pinos entram na última tarefa. Na Tudo Caro são 22 tarefas, na Cima4 são 13. O gerador conserva o contexto 2D do canvas da página, a transformação, os filtros, a ordem dos preenchimentos e o recorte. Não muda a dimensão da fonte, não lê pixels e não altera a cópia nos ladrilhos. O custo do raster pode ser pago ao devolver a vez ao navegador. A entrega de comandos ao canvas por si só não prova que o raster terminou.

O primeiro quadro consome o mesmo canvas e termina imediatamente os comandos restantes se necessário. Não espera outra tarefa nem atrasa a largada por uma barreira explícita. Quando o Rapier já está na página e a simulação fica pronta de modo síncrono, o caminho local não agenda trabalho. O teste simples e os 198 canhões sem pedras também não agendam. Trocar para 2D, sair ou restaurar a tela descarta a preparação. A sonda ciclo manteve o Rapier suspenso na Tudo Caro, abriu em 2D, alternou, saiu e reabriu. Os lotes anteriores pararam em cada cancelamento e não houve erro de página.

## Camada e física

Chrome for Testing 159.0.8154.6 em Xvfb com RTX 4090 Laptop via Vulkan e SwiftShader com Canvas 2D em software. A resolução interna do piso independe do DPR. Em cada pista e raster, duas bases e uma candidata na mesma página, com comparação direta de cada RGBA e SHA-256 dos vetores. A versão em fatias cede a vez também depois do último lote. As 14 comparações, somando 504.018.376 bytes da candidata, deram zero pixels diferentes. As duas bases coincidiram em todos os casos.

O ensaio separado com OffscreenCanvas executou os traços no Worker, transferiu o ImageBitmap e leu a cópia em um canvas limpo na página. Zero diferença na RTX. No SwiftShader as sete pistas divergiram, somando 145.218 pixels. Essa alternativa foi abandonada antes da integração. Os dados camada-* e fatias-* incluem as dimensões, os hashes das três leituras, o número de pixels diferentes e o primeiro exemplo.

| Pista | Pedras | Diferenças com o Worker de sombras em software | Diferenças com fatias nos dois rasters |
|---|---:|---:|---:|
| Cima1 | 3 | 8.569 | 0 |
| Cima2 | 7 | 8.688 | 0 |
| Cima3 | 6 | 11.908 | 0 |
| Cima4 | 91 | 46.467 | 0 |
| Apocalipse | 2 | 6.296 | 0 |
| Peças v2.5 | 2 | 6.609 | 0 |
| Tudo Caro | 162 | 56.681 | 0 |

A sonda de origem na Cima1 em SwiftShader isolou a divergência antes da transferência. O módulo extraído desenhando no canvas da página repetiu o hash b8c3ad7f0bd7 da base. O Worker produziu ed597ba131a2 tanto na leitura direta quanto na cópia do bitmap, em três configurações de OffscreenCanvas, criado nele, transferido da página ou vinculado a um canvas HTML. Ver [dados de origem](dados/origem.json).

A execução de `bancada/conferir.mjs comparar` contra `39535c19b2e2a7419da390d8d965c381053ea816` deu 57/57 referências e 2/2 casos adicionais de desvio iguais. As duas falhas esperadas do controle negativo foram as mesmas na base e na candidata.

## Composição

A prova cobre a abertura e os primeiros três quadros da porteira em 1280 × 720 CSS, DPR 1 e 2, custos internos de 2 e 9 ms, nos dois rasters, com e sem Worker de física. Cima4 e Tudo Caro usam 1.000 bolinhas. Na tentativa inicial com 1.000 nos 198 canhões, o distribuidor da bancada encontrou só 357 posições separadas e recusou a montagem. O arquivo piloto-1000.jsonl conserva o erro e as duas provas válidas anteriores. Refiz o perfil inteiro com 200 bolinhas nos canhões, mantidas nas duas séries. O piloto fica fora dos totais.

Na série sem espera extra, os 48 trios tiveram os mesmos RGBA na abertura e nos três quadros 3D. São 192 comparações, 96 controles e nenhuma variante. O relógio do desenho permaneceu controlado. A física rodou no Worker em 16 aberturas com pedras e as 16 terminaram a camada antes do quadro. Com a física na página, as 16 aberturas com pedras terminaram a camada dentro do desenho. A Cima4 adiantou 7 a 11 tarefas na RTX e 5 em software. A Tudo Caro adiantou 6 a 8 na RTX e 4 a 5 em software. Os canhões não anteciparam nenhuma tarefa.

Na série com a camada pronta, a bancada manteve a importação do Rapier bloqueada até a conclusão da pintura. Isso reproduz a oportunidade de uma carga demorada mesmo sem Worker e força o consumo do resultado completo. Das 192 comparações, as 48 aberturas e 141 dos 144 quadros 3D coincidiram. Foram 396 controles da base. Somadas as duas séries, houve 381 coincidências e três exclusivas em 384 comparações, com 492 controles. Não houve divergência de estado ou de câmera.

### A Cima4 que reprovou

RTX, DPR 1, custo interno de 9 ms, física na página. A abertura coincidiu. Nos quadros 1, 2 e 3 da porteira, a câmera efetiva foi a mesma nas três páginas, com centro em (−4365,7035, 22290,23541018978) e zoom 0,012406605562353177. A comparação também exigiu o mesmo estado e assinatura da física. A base produziu duas variantes por quadro, 299 e 3 vezes, respectivamente. Os três hashes da candidata ficaram de fora das 302 tomadas, incluindo as 300 adicionais. Para cada quadro, a diferença para a primeira base atingiu 19.166 pixels, máximo de 18 por canal, entre x=404…695 e y=82…719. Os prefixos de SHA-256 seguem abaixo.

| Quadro | Base em 299 | Base em 3 | Candidata em 0 controles |
|---|---|---|---|
| 1 | e1706a8f9cc9 | 8c83381d5bf3 | a9888de71451 |
| 2 | d0b0e6159039 | 3e58a63c60a9 | 20e05bc0dc76 |
| 3 | b4f72f69d08f | d746e854a763 | a6b9cf809539 |

Os hashes completos estão em [dados da fita](dados/rtx-1-0-9.jsonl). Os RGBA comprimidos e o leitor [pixels.mjs](pixels.mjs) permitem conferir a diferença sem redesenhar. Uma repetição da candidata que volte ao hash da base não elimina essa ocorrência.

A ordem interna da camada é a mesma, mas o recorte e as pedras agora passam por várias tarefas e antecedem a criação da sombra da plataforma. Isso altera o histórico de comandos da composição acelerada. É uma hipótese para o desvio. A leitura isolada da camada não registra o estado do raster durante a composição que falhou. Não foi identificado um comando específico do navegador como causa.


## Tempo do clique à primeira leitura

Tudo Caro, SwiftShader, 1280 × 720 CSS, DPR 1, 200 bolinhas, semente 123456789, Rapier local frio em página nova e 3D já escolhido. A sonda da F120 adaptada abre a definição e aciona o botão Testar. O fim é uma leitura de um pixel da tela após as bandeiras. O próximo rAF fica registrado à parte. Não mede a apresentação no monitor. O CDP limita a página antes do clique. A taxa solicitada não implica a mesma desaceleração no Worker. Nas duas velocidades houve duas ordens inversas por par, 16 aberturas no total. As médias são indicativas. A carga, as frequências e a câmera de cada tomada constam em tempo-*.json.

| CDP | Física | Clique base, s | Clique candidata, s | Média base → candidata, s | Variação do tempo | 1ª cópia média, s | Tarefas antes do quadro |
|---|---|---|---|---|---:|---|---|
| 1× | página | 10,18 / 14,13 | 16,13 / 14,61 | 12,15 → 15,37 | +26,5% | 4,06 → 4,19 | 4 / 4 |
| 1× | Worker | 16,14 / 11,47 | 12,13 / 10,32 | 13,80 → 11,22 | −18,7% | 3,61 → 0,00 | 22 / 22 |
| 4× | página | 38,00 / 35,73 | 43,53 / 33,17 | 36,86 → 38,35 | +4,0% | 13,07 → 9,73 | 4 / 4 |
| 4× | Worker | 23,01 / 34,70 | 27,29 / 19,08 | 28,86 → 23,19 | −19,7% | 14,61 → 4,66 | 13 / 17 |

Com Worker a 1× a produção terminou em 6,72 e 4,47 s, antes da física em 10,67 e 9,37 s. A primeira cópia marcou zero na resolução do relógio. A 4× os pares mudaram de sinal. A economia média de 9,95 s na cópia caiu para 5,67 s no clique. A simulação ficou disponível em média aos 14,90 s contra 7,72 s na base. A primeira fatia pode disputar a página com a importação do motor e o envio da pista.

Na página, as quatro tarefas adiantaram as paredes e 24 das 162 pedras. A 4×, o início da criação síncrona passou de 1,58 para 4,64 s em média. Durante essa criação a página não executa outra fatia. Reduzir o custo da cópia não garante redução no clique. Os lotes também podem bloquear a interação por centenas de milissegundos ou mais em software. O próximo ensaio que recomendo é antecipar a preparação inteira de criarDesenho, em uma tarefa depois do envio da pista ao Worker de física. Assim se preserva a ordem relativa de plataforma, piso, adesivos e texturas. O risco é bloquear o botão Voltar durante o raster. Medir essa latência e começar pela Cima4 que reprovou. Para a física local, testar o reaproveitamento da camada entre aberturas idênticas com invalidação explícita por pista, ajustes e perda de contexto. O ganho esperado aí se restringe a reaberturas.

Veja [como reproduzir](REPRODUZIR.md) e [o conferidor](conferir.mjs).
