# Reta gigante: hipótese investigada, reprodução na interface pendente

Em 02/12/2026, não reproduzi a sequência relatada na interface. O relato do Marco é uma lembrança imprecisa da live e não determina qual funil, qual largura ou a ordem exata das operações. Também não testei a física, não gerei códigos de pista e não capturei imagens dos passos; esses pontos permanecem pendentes.

## O que foi medido

Na base `bancada` (`395c6fc5e486c00e3c72272181368368e85def25`), executei as funções originais de `blocos.js` em Node, preso às CPUs 26–27. Isso testa funções de geometria, não a interação no editor:

1. Criei um bloco `funil` (nome na biblioteca: **Afunilado**) e defini `largura` de saída como 600.
2. Criei uma Reta padrão e encaixei sua entrada na saída do Afunilado com `encaixar`. A Reta ficou com `corredor: 600` e `comprimento: 400` (padrão inicial: 160 e 400).
3. Copiei os dados da Reta e retirei o Afunilado da lista construída para o experimento. Ambas as retas mantiveram `corredor: 600` e `comprimento: 400`. Isso simula a cópia e remoção dos dados, mas não executa os eventos de copiar, colar ou apagar do editor.
4. Encaixei uma segunda Reta na saída da cópia. `montarPista` identificou a ligação `[3,4,0,0]`; a nova Reta também recebeu corredor 600. A montagem avisou que faltam Começo e Final: não é uma pista de teste válida.

Variações no mesmo teste de funções: largura de saída 100 e 160 foram herdadas; com 60, o parâmetro bruto da primeira Reta recebeu 60, mas a largura efetiva na geometria é limitada ao mínimo 80 de Reta, e a Reta seguinte recebeu 80. Com `funil3d` (nome na biblioteca: **Funil**) e parâmetros padrão, a saída medida foi 160 e a Reta recebeu 160. Não testei alteração de largura por alça, ordem de copiar antes/depois, posição de colagem ou seleção múltipla pela interface.

## O que o código indica

- `blocos.js:173` define o Afunilado com `largura` no fim de 60 a 600; `blocos.js:114` define a Reta com comprimento padrão 400 e corredor padrão 160, limitado de 80 a 600.
- `blocos.js:543` copia a largura `W` da saída para `params.corredor` da peça encaixada pela primeira entrada, exceto peças de largura fixa. Em `blocos.js:297` o Funil 3D é de largura fixa; `blocos.js:431` normaliza seu corredor para 160.
- `editor.js:1010` copia os dados selecionados, `editor.js:1027` cola cópias com novos IDs e deslocamento, e `editor.js:955` apaga os IDs selecionados sem redefinir os parâmetros dos demais. Isso é compatível com a hipótese de uma Reta larga continuar larga após apagar o Afunilado; ainda falta confirmar o fluxo na interface.
- `editor.js:1617` calcula conexões livres pelo ímã; `blocos.js:597` detecta ligações por posição e direção. A Reta larga mantém entrada e saída; a ligação adicional acima foi observada nas funções, não por arraste.
- Se «gigante» significar **comprimento**, há outra hipótese: o encaixe duplo pode ajustar o comprimento de uma Reta alinhada entre 60 e 3000 (`editor.js:1660`, `editor.js:1685`, `editor.js:1813`). Não observei esse ajuste no experimento e não sei se explica o relato.

## Limitação da tentativa

O editor abriu na página inicial pela prévia do T3, mas a prévia não oferece controle verificável da afinidade de CPU do navegador. A instrução da frente exige Chromium preso às CPUs 26–27; por isso não executei a sequência interativa nem fiz afirmações sobre ela. O servidor local foi encerrado. A prévia recebeu solicitação de fechamento, mas continuou listada pelo T3. Para concluir, é necessário repetir no Chromium/Playwright com afinidade verificável, registrar imagens e códigos antes/depois, e testar uma pista válida com bolinhas observando se atravessam o piso ou paredes.
