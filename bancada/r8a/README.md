# R8a · GUDE GUDE v2.97

**Recomendo retirar seis dos 14 PRs da fila de portes.** O autor incorporou o trabalho de 7, 16, 18, 19, 20 e 21. O 4 continua em versão reduzida. Restam oito portes e uma correção de uma linha na interface da batalha. A física da corrida se manteve. O controlador que guarda a velocidade recebida por referência pode tomar outra decisão já no primeiro passo.

Análise de 14/12/2026, Node 26.15.0. Base dos PRs `b340a53`, controle `d4de034`, alvo `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b`. O alvo muda nove arquivos (+385/−94). A [bancada-2.97](https://github.com/raiomarco/gude-gude-editor/blob/39535c19b2e2a7419da390d8d965c381053ea816/bancada/v297.md) só acrescenta material à de `992da96`. O mapa é local aos SHAs indicados. Nenhum PR foi fechado, comentado ou atualizado.

## 1. O que mudou na física

| Prova da v2.96 contra a publicação | Iguais | Interpretação |
| --- | ---: | --- |
| Oficiais | 8/8 | Quatro pistas com 200 e 1.000 bolinhas |
| Extras | 9/9 | Inclui checkpoint, canhões, portais, caixas e funil |
| Estresse | 10/10 | Cinco pistas com 200 e 1.000 bolinhas |
| Queda | 16/16 | Grades, cortes, isolamento e estado para desenho |
| Botão e porta | 1/1 | 1.200 resumos |
| Sondas v2.95 | 6/6 | Dois bumpers, dois portais, parede em partes e CCD |
| Sondas v2.96 | 5/6 | Só arena-batalha falha, em depois() no passo 1 |

**55/56 na prova estrita.** O [conferidor original](evidencias/v296-contra-v297.txt) interrompe o arquivo de arena na primeira asserção. Repeti as [cinco restantes](evidencias/sondas.txt) separando os casos do JSON, sem mudar os testes. O autor não publicou arena.js. A prova usa os corpos, a pista e o Rapier reais com um controlador de bancada. Não sabemos se o controlador da live conserva o vetor.

**Referências.** Os seis JSONs dos 44+6 casos foram gravados novamente. Os [SHA-256](evidencias/referencias.sha256) coincidem com os anteriores, inclusive os 6.285 resumos. A referência nova de arena repete os 360 resumos antigos com o controlador copiando os componentes no recebimento. Só o nome do primeiro caso muda. Mantive também a prova estrita original. O novo portal gira a saída 90° e aplica 80% de velocidade. No passo 6 sai com (−1,592849, 9,513521) m/s nas cinco variantes. A [repetição da publicação](evidencias/v297-aa.txt) verifica 57 casos comuns e 2 diagnósticos separados, 6.825 resumos no total. Reprodução do defeito não conta como aprovação da correção.

### Como reproduzir o vetor compartilhado

1. Na reta com turbos sobrepostos 6 e 7, largar duas bolas nas posições (1710, −28) e (1710, 28) px com velocidades (18, 0) e (4, 0) m/s. Instalar `sim.batalha`. Em cada `empurrar`, guardar o próprio argumento e uma cópia dos números. Aplicar impulso vertical de sinais opostos, de módulo massa × PASSO × 2.
2. A leitura de entrada bate com `linvel()` nas 120 chamadas. O CCD inicial é ligado para a primeira e desligado para a segunda. Em fisica.js, linhas 943, 958–964, o mesmo `sim.leituraDoPasso` serve aos dois callbacks. Quando chega a segunda, o vetor da primeira já vale (4, 0). Sem salto, a expressão à direita do operador lógico também usa o objeto compartilhado.
3. Depois de avançar o mundo, as leituras de posição e velocidade voltam a escrever no objeto (1066 e 1230). Em `depois()` (1291), ambos apontam para (3,9800994396209717, −0,03316749632358551). Consultar só x e y durante a chamada preserva a assinatura b02a62a1. Guardar o valor por referência perde o estado de entrada.

| Variante | Objetos distintos em 120 chamadas | Valores alterados após 60 passos | Uma bola, velocidade guardada / impulso / assinatura |
| --- | ---: | ---: | --- |
| v2.96 | 120 | 0 | 18 / sim / f942c1e0 |
| v2.97 publicada | 1 | 120 | 17,910448 / não / a20ba5ef |
| v2.97 com bundle da v2.96 | 120 | 0 | 18 / sim / f942c1e0 |
| Porte da R7, 5cd6889 | 120 | 0 | 18 / sim / f942c1e0 |
| v2.97 com linvel próprio | 120 | 0 | 18 / sim / f942c1e0 |

Os [20 controles de identidade](evidencias/vetores.jsonl) cruzam salto e CCD ligados e desligados. Repeti os 20 em Worker de Node com controlador instalado no próprio processo de simulação. Isso não prova transporte do controlador pelo Worker do PR 17. Na [sonda de uma bola](evidencias/sondas.txt), o controlador aplica impulso lateral de uma unidade de velocidade se o x guardado for ao menos 18. O amortecimento já substituiu a leitura ao decidir. O primeiro resumo passa de e9970452 para 03324387. O limiar é um exemplo da bancada.

**Correção isolada testada** em [fisica.js, linha 964](https://github.com/FelpsFelpsFelps/gude-gude-editor/blob/d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b/fisica.js#L964). Manter as leituras rápidas internas e entregar um vetor próprio apenas à batalha, depois de definir CCD.

```js
if (sim.batalha) { sim.batalha.empurrar(b, b.corpo.linvel()); continue; }
```

Com essa linha o controle da v2.96 volta a passar. Critério para a correção é passar os 57 casos comuns, o controle de vetor próprio e a arena estrita. Para portes independentes que preservam o comportamento da publicação, usar 57 + diagnóstico de desvio. O novo contrato de aprovação está descrito em [v297.md](https://github.com/raiomarco/gude-gude-editor/blob/39535c19b2e2a7419da390d8d965c381053ea816/bancada/v297.md).

## 2. O que foi incorporado

O [mapa linha por linha](evidencias/linhas.tsv) cobre todas as 348 linhas acrescentadas pelos seis heads sobre b340a53. Número simples indica correspondência literal, til indica trecho alterado ou deslocado, “antes de” indica comentário ausente. As [46 remoções dos PRs 7 e 16](evidencias/remocoes.tsv) apontam para os intervalos de substituição nos heads. A retirada isolada de externo.js 259 move a seleção dos botões para escolherModoDoTeste. As linhas abaixo se referem à publicação.

### PR 7 · 59a36b3

| Trecho no head | v2.97 | Resultado |
| --- | --- | --- |
| Bundle 2–30 | 2–30 | Arquivo inteiro igual em 59a36b3, 5cd6889 e d0b95ec, objeto Git 972bef98c4dd6fb1f7bb3da5b34d5b8fa590df05. Mesmo WASM, extração, liberação de vetor e rotação e três métodos no protótipo |
| fisica.js 927–935 | 934–940 | Mudou o comentário, compactou as duas funções e preservou o recuo para linvel e translation. turboEmbaixo fica antes delas |
| 938, 953, 955 | 943, 958, 960 | Mesmo objeto por mundo, captura imediata de vx0/vy0 e limiar de CCD |
| 1015, 1020, 1030, 1052, 1059–1060, 1066 | 1022, 1027, 1037, 1059, 1066–1067, 1073 | Mesmas leituras de direção, transmissão às pás, posição, ângulo e velocidade |
| 1143, 1181, 1195–1196, 1201, 1223 | 1150, 1188, 1202–1203, 1208, 1230 | Funil, pouso, portal, canhão e movimento no piso preservados |
| 1289, 1309, 1321–1322 | 1297, 1317, 1329–1330 | portalDaBolinha recebe leitura e atravessarPortal recebe v. A rotação e a escala consomem os números antes de nova leitura |
| 1355, 1364, 1384, 1391, 1398 | 1363, 1372, 1392, 1399, 1406 | Mesma passagem de leitura às pás e mesma cópia para Float64Array |

As 25 linhas funcionais após os helpers e as 29 do bundle coincidem literalmente. O head original não tinha batalha. Contra 5cd6889, o único desvio funcional de fisica.js é o argumento de empurrar. **Encerrar o PR de desempenho por incorporação e tratar a correção em separado.** Não há ganho incremental demonstrado em reaplicar o 7.

### PR 16 · 26be235

| Head → publicação | Comparação |
| --- | --- |
| editor.js 494–495 → 494–495 | Mesma recusa imediata sem segundo requestAnimationFrame, comentário reescrito |
| externo.js 155–168 → 182–195 | carregarRapier literal, guarda por vez antes de init, promessa compartilhada e reset no erro. Estado ganha quadro inicial 0 do PR 19 |
| 177–197 → 204–221 | WebAssembly verificado com texto novo. Mesmo reset de erro, nova leitura de contexto, try de ajuste e enquadramento. Acrescenta retomada do aviso |
| 230–256 → 254–278 | Mesmos testes de vez, canvas e enquadramento pendente no Recomeçar. Mesma limpeza após carga e montagem. Dois comentários removidos e um revisto |
| 279–280 → 301–302 | Invalida a carga e cancela o quadro. A saída também solta referências e suspende o aviso |
| 291–306 → 317–332 | Mesmo seletor de modo, tentativa após erro e aviso com texto parametrizado |
| 316–328 → 355–376 | Validação e resize equivalentes, mensagem menor. Novo listener de restauração, imediato e segunda limpeza em 1 s |
| 434–437 → 504–506 | Mesma trava após erro e um próximo quadro se rodando |
| 475–488 → 544–557 | O autor confere o contexto **antes** de mudar para Simples e limpar a tela. O head conferia depois. Em falha só do 3D os dois avisam e desenham 2D no mesmo quadro. Texto atualizado |

São 63 de 83 linhas literais. **Encerrar por incorporação.** O autor distingue perda do contexto de falha só no 3D. O [controle com dependências simuladas em Node](evidencias/testar.jsonl) confirma essa ordem. Há uma ponta nova a testar no navegador. Se o contexto já está perdido na abertura, aoTestar sai antes de verPistaToda e de marcar enquadramento. Sem simulação, a restauração chama recomecar(true) e não passa por ajustarTela. A sonda registrou manter=true sem dimensionamento nem enquadramento inicial. Verificar primeira abertura com checkpoint, tela redimensionada e câmera anterior. O PR 16 não traz essa recuperação. Não há aqui confirmação de sintoma visual em navegador.

## 3. Mapa dos 14 heads

[Resultado de git merge-tree --write-tree](evidencias/mesclas.tsv) com base d0b95ec à esquerda. Sete limpos e sete com conflito. Dos limpos, **três devolvem exatamente a árvore f28241b50ecabc67e2eab6303a077648e4b55a35 da publicação**. Entre os que conflitam também há trabalho já incorporado. As árvores com conflito contêm marcadores e não são candidatas.

| PR · head | Mescla | Classe e ação |
| --- | --- | --- |
| 4 · c80317e | Conflito em codigo.js | Parcial. Só o comentário de primeiroEncaixe disputa o mesmo trecho. Preservar o do autor. O reduzido c84cb44 (5ae63d3 + c84cb44) mescla limpo e muda só codigo.js, +66/−38. Revalidar Ligação e geometria com a versão nova no código da pista |
| 7 · 59a36b3 | Conflito em fisica.js | Incorporado. Conservar turboEmbaixo e os dois helpers publicados. Isolar a correção do vetor |
| 8 · 4dd5ddb | Limpo | Rebase. A mesma árvore 460017a resulta de 54fe1ca. Conferir grade fina, bordas, pisos retirados e raio duplo |
| 9 · e156035 | Dois conflitos em fisica.js | Usar a resolução de 4071e32, limpa em d0b95ec. Grades preparadas de p, cópias mutáveis por mundo, batalha nula, caixas com campos de c, fixa e quique ?? 0.2. Preservar cápsulas, escala e leituras rápidas |
| 11 · e4d8a22 | Limpo | Rebase. Repetir ordem, larguras, encontros e caixas dos botões em 31/32/33 botões e 511/512/513 paredes. Integrar com 22 |
| 13 · bb34b60 | Limpo | Caminho novo. O cache sobrevive à restauração se não for invalidado. Limpar os três mapas globais de texturas, miniaturas e contador de pixels. Recriar o atlas por desenho, incluindo restauração da própria fonte com identidade inalterada. Cobrir editor e Testar |
| 14 · 205daab | Dois conflitos em editor.js e um em externo.js | Conservar montagemCompleta, erro do retorno e recusa imediata sem segundo quadro. Preservar camadas mutáveis e contextrestored com a chave de análise. Manter guarda WebAssembly antes do reuso. Limpar chaveDaPistaDoTeste na saída ou exigir teste.pista presente. Ordenar checkpoints pela pista efetiva |
| 16 · 26be235 | Um em editor.js e dez em externo.js | Incorporado. Preservar o tratamento novo de perda do canvas |
| 17 · 97eb88f | Seis em externo.js | Conflito e caminho novo. Reintegrar o motor na máquina de estados publicada. Ver detalhes abaixo |
| 18 · 25e8a3e | Árvore igual | Incorporado. As 92 adições coincidem, inclusive grade de pisos, interseções, pares dirigidos e invalidação no gesto. Não reaplicar |
| 19 · a630813 | Cinco em externo.js | Incorporado. 44/44 adições literais, inclusive liberação, sinal de carga, quadro e prazo restante do aviso. Não reintroduzir estado antigo ao portar 14 ou 17 |
| 20 · e04671c | Árvore igual | Incorporado. 26/26 adições, incluindo WeakMap por pista e recuo acima de 64 mil pontos |
| 21 · 5117a08 | Árvore igual | Incorporado. 40/40 adições, incluindo índice sob demanda, prioridade e empate por ordem |
| 22 · c9f678e | Limpo | Rebase. Preservar fallback de coordenadas não finitas e faixa ausente. Verificar emendas, extremidades, polígonos grandes, NaN e infinito |

**Armadilhas do 17.** O resultado bruto declara vez duas vezes no mesmo escopo de recomecar e ainda incrementa o contador no ramo do Worker. Ao sair também invalida e cancela em duplicidade. Usar uma geração por operação, reaproveitar carregarRapier no recuo, honrar teste.enquadrar inclusive enquanto motor.pronto não resolve, descartar respostas tardias e fechar o motor antes de liberar o mundo local. Guardar o identificador do quadro nos dois modos. Não agendar outro enquanto quadroPendente estiver ativo. Preservar a distinção entre falha do motor, desenho 3D e canvas perdido, as camadas mutáveis e a câmera usada no quadro assíncrono. Testar restauração durante carga, troca de modo, saída, reentrada e recuo. O controlador com funções não atravessa postMessage. A arena sintética deve ser instalada dentro do motor que a executa.

**Triagem das cópias de física.** [Resultados](evidencias/portes.txt) com o comparador de checkpoints da R7b-1. A base de comparação é sempre d0b95ec. Maratona e Tudo Caro, três bandeiras em cada uma, 30 bolinhas, posições iniciais e 300 passos por bandeira com Object.is. Os portes de 8 e 9 são árvores em diretório temporário, com o mesmo bundle da v2.97. A combinação usa merge de três vias de fisica.js sobre a publicação. Os controles de cópia e defeito rodam antes de trocar apenas a linha de empurrar em cada cópia. Os cinco alvos (v2.96, correção isolada, 8, 9 e 8+9) passaram nos 30 checkpoints. Em cada um dos três portes passaram 15 casos antes da correção e 8 depois (69/69 no total). São sondas dirigidas. A bateria completa de cada porte continua pendente.

## 4. Imagem e roteiro de comparação

**Regerar a base das três baterias em d0b95ec.** Esta etapa mapeou o código e simulou eventos em Node. Não capturou RGBA em navegador, não mediu custo de desenho nem aprovou paridade visual.

| Superfície | Diferença frente a d4de034 | Ajuste de prova |
| --- | --- | --- |
| Início e marca | Pistas e Feedback já existiam na v2.96. No início muda o texto de versão. As faixas novas do editor e Testar mostram versão, FELPS, Discord e Feedback. São elementos fixos do DOM, fora do canvas | Capturar a janela composta além de getImageData, conferir hover e alvos sem navegar. Cobrir início, construção, código, Simples, 3D e retorno |
| Editor | index.html 901–921. Faixa de 20 px e deslocamento de 14 px acima de 760 px de largura. Até 760 inclusive, altura 22 px e deslocamento 18 px. Biblioteca e ferramentas sobem, painel muda e gaveta móvel continua no topo | Verificar 759/760/761, janela estreita e painel aberto/fechado. areaLivre em editor.js 1402 usa retângulos reais. Câmera, centralização, avisos e arrasto podem mudar o próprio canvas. Recalcular coordenadas pelo DOM |
| Testar | Gaveta e centralizar passam de 14 para 28 ou 32 px do fundo. O canvas continua ocupando a janela. O ajuste da pista usa a barra do topo, sem subtrair a faixa | Conferir checkpoint, zoom, gestos e V com a câmera efetiva. A faixa por si só não altera a leitura RGBA do canvas. Capturar também recusa de WebAssembly, aviso 3D, erro e retomada |
| Recuperação | bolinhas.js repinta adesivos, luz e brilho. desenho.js 2975 limpa listras e superfícies. editor.js 3181 e externo.js 358 invalidam camadas imediatamente e após 1 s | Forçar perda real onde disponível e testar também a ordem de eventos controlada. Capturar antes da perda, erro, retorno, primeiro quadro, 999 e 1.001 ms, restauração tardia de fontes, troca de cena, zoom, tema e miniaturas |
| Desempenho | Leituras do Rapier, cache de zoom, mouse e pares de voos não mudam intencionalmente a pintura regular. Podem mudar tempo, número de passos e ramos de custo. A luz agora limpa a superfície antes de repintar | Fixar relógio, semente e agenda. Comparar custo real à parte. Não inferir igualdade de pixel só pela igualdade das trajetórias |

* **F73.** Manter 1280×720, 320×239, 585×464, 911×697 e 1920×1080, abertura e sequência. Repetir normal, queda, Simples e 3D, câmera fixa e seguindo. Incluir a arena pendente da R7a, com dois anéis e centro, contornos, sombra radial, escala, raio mínimo, atlas, tremor e troca de ladrilhos pré-pintados. Repetir restauração antes e depois da queda, inclusive com caches quentes. Não importar hashes históricos.
* **R5.** Conservar portal e bumper por versão, cartões, gesto, retorno, checkpoint e arrasto. Acrescentar comparação da composição HTML, perda durante a abertura, repetição no mesmo checkpoint e retomada após sair. Os leitores de RGBA de a84e84f capturam canvas. Para medir a faixa é necessária uma captura composta com fontes e escala estabilizadas.
* **Seis cortes.** Preservar três seguindo a bolinha e três junto ao piso por pista, tremor e queda inteiros em 1280×720. Registrar a câmera de fato passada a desenharQuadro em cada quadro, poses, placar e física. Manter uma série sem falha e acrescentar uma com restauração durante tremor e queda. Os cortes não viram prova de DOM.
* **Infraestrutura.** Em a84e84f, perfil.sh injeta o head 97eb88f por merge-tree quando Worker está ligado. Isso conflita agora. Primeiro portar o 17 como controle dedicado, validar contra o motor principal e só então usar o mesmo transporte nos dois lados. Substituir bases antigas, inclusive d4de034 dos cortes e b340a53 da R6c. Rever âncoras de instrumentação de quadro, modo 3D, camadas e câmera. Verificar que o Worker foi realmente usado.
* **Aceite conforme AGENTS.** Janela Xvfb, RTX confirmada e software, DPR 1/2, custos fixados em 2/9 ms, com e sem Worker nas rotas suportadas. Zero diferença RGBA no mesmo perfil e mesma câmera. Com abertura instável, pelo menos cinco repetições. Se a própria base variar, registrar conjuntos e frequências por quadro com 30 extras quando necessário. Investigar variante exclusiva da candidata com pelo menos 300 tomadas da base. Sem reprodução na base, reprovar. Guardar imagem de toda divergência.

## 5. Lotes recomendados

Cada porte parte de d0b95ec. O lote indica dependência de prova e a ordem para integrar. Exigir a bateria comum, o controle da batalha adequado ao objetivo, os seis cortes, paridade visual e ganho acima do ruído A/A na operação prometida. Não extrapolar tempos da v2.95 ou v2.96.

| Lote | Ordem | O que precisa demonstrar |
| --- | --- | --- |
| 0 · controles | Correção isolada da batalha e controle do Worker 17 | Vetores distintos e estáveis, mesma trajetória imediata, impulso tardio correto. Em trilho independente, validar o Worker contra o motor local antes das comparações dos demais portes com Worker |
| 1 · física | 8 → 9 → 8+9 | Custo de grade, criação fria, Recomeçar e bandeira quente. Repetir isolamento entre mundos e cortes, raio, quique zero, CCD, roletas, portal e batalha com e sem a linha corrigida |
| 2 · código | 4 reduzido, em paralelo à física | Separar ganho de Ligação e de geometria. Bytes e decodificação em automático e modos forçados, versões legadas e novas, rejeições, custo em janela |
| 3 · montagem | 11 → 22 → 11+22 | Mesma ordem, avisos, lados e limites dos índices. Revalidar os caminhos incorporados de pares e ponteiro |
| 4 · desenho | 13 | Imagens fria e quente, zoom de ida e volta, limiar do atlas, arena, descarte real, restauração de fontes, camadas e miniaturas. Medir custo e memória |
| 5 · editor e Testar | 14 → 17 → 14+17 | Abrir e editar, reutilizar só análise válida, Recomeçar durante carga, uma montagem por abertura, checkpoint, prazo e recuo do Worker, manter câmera e aviso, recuperar contexto e liberar ao sair. Incluir 13 no último cruzamento |
| 6 · integrada e página | Conjunto aprovado sobre a v2.97 | Repetir F73, R5, cortes, checkpoints, arrasto, testes de falha e de memória nos dois motores. Conferir marca, links, versão da interface e do pacote. Não promover uma árvore apenas pelos resultados desta auditoria |

**Por que repetir os bytes do 4.** O arquivo codigo.js é idêntico entre d4de034 e d0b95ec (objeto Git 34551177). Ainda assim, na linha 271 ele escolhe entre a versão corrente e a de compatibilidade 2.9. Em [32 combinações](evidencias/versao.jsonl), o reduzido aplicado à v2.97 reproduziu os bytes e a leitura da própria v2.97 em 32/32. Contra a v2.96, oito entradas legadas permaneceram iguais. Nas outras 24, os bytes mudaram e o conteúdo decodificado mudou só em jogo e versao. Duas pistas, com e sem Ligação, quatro versões de entrada, automático e formato 9. Em cada linha os hashes seguem a ordem v2.96, v2.97, v2.97 com o reduzido.

## Reprodução

Na raiz desta auditoria, com as revisões indicadas disponíveis no Git, use caminhos absolutos em `t` (pasta temporária vazia) e `b` (subpasta bancada de bancada-2.97). Execute dentro das unidades de carga previstas em bancada/AGENTS.md. Os testes de Node não dependem de navegador. Os dois roteiros com xargs usam no máximo quatro processos de conferência.

```bash
set -euo pipefail
r="$PWD/bancada/r8a/roteiros"
mkdir "$t"/{mapa,controles,aa,gerada,anterior}
python3 -I "$r/conferir.py" "$b"
python3 -I "$r/mapa.py" "$t/mapa"
node "$r/testar.mjs"
bash "$r/sondas.sh" "$b" "$t/controles"
node "$r/vetores.mjs" "$t/controles" "$b"
bash "$r/portes.sh" "$b" "$t/controles"
mkdir "$t/controles/reduzido"
tree=$(git merge-tree --write-tree d0b95ec c84cb44)
git archive "$tree" | tar -xC "$t/controles/reduzido"
node "$r/versao.mjs" "$t/controles" "$b"
git archive 992da96 bancada | tar -xC "$t/anterior"
(
  cd "$t/anterior"
  for f in bancada/referencia-d4de034*.json; do
    echo "$f"
    node bancada/conferir.mjs comparar "$t/controles/v297" "$f" 2>&1 || echo "status=$?"
  done
)
cd "$b/.."
sha256sum -c "$r/../evidencias/referencias.sha256"
bash "$r/repetir.sh" "$t/controles/v297" "$t/aa"
bash "$r/gravar.sh" "$t/controles/v297" "$t/gerada"
```

O último comando regrava os 50 casos herdados, juntando as cinco partes de estresse na ordem original. Para gravar também os casos dirigidos e os dois controles de comportamento, siga [v297.md](https://github.com/raiomarco/gude-gude-editor/blob/39535c19b2e2a7419da390d8d965c381053ea816/bancada/v297.md). O roteiro de sondas usa somente cópias extraídas com git archive. O de portes modifica as cópias 8, 9 e 89 depois da primeira rodada para testar a correção. Use uma pasta vazia em cada reprodução. O roteiro conferir.py verifica os registros já preservados e os JSONs da bancada. Para comparar duas execuções, desconsidere o caminho absoluto na pilha de erro da prova estrita e a ordem dos logs gerados em paralelo.
