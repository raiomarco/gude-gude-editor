# F109 · O que as quatro alterações preservam

Os commits em [mesclas.tsv](dados/mesclas.tsv) têm pai direto b340a53. A terceira coluna identifica um dos 14 heads pedidos, a quarta é a saída de git merge-tree --write-tree e a quinta é a árvore resultante. O braço Worker usa as quatro árvores com 97eb88f e dois controles do próprio 97eb88f. O braço síncrono usa as quatro revisões puras e dois controles de b340a53.

## Recorte

A [busca](dados/recorte.txt) inclui a base, a bancada em 43a5659, a bancada v2.95 em 6b8e269 e o Worker em 97eb88f. O resultado de recorteDaTela só chega a rec e d.recorte. O primeiro usa postes e perto. Do segundo só se consultam chave e pista antes de reutilizar o resultado. Permanecem as caixas dos obstáculos, que desenharPlataforma ainda usa. A remoção limita-se às duas propriedades internas sem consumidores.

## Índice das paredes

Em b340a53 não existe indiceDaPlataforma. A referência da A22 é a otimizada 5299be8. Portamos a árvore de caixas por trechos, somente para paredes, com até 16 itens por folha. A consulta conserva a ordem e pode incluir todo um trecho por segurança. O custo medido inclui construir a árvore uma vez por pista a cada tomada fria. Todas as peças passam por desenharCanhao, inclusive fora do recorte pelo pincel cego.

Cada componente da direção e da normal tem módulo até 1 no caminho indexado. O raio começa em p, a no máximo M = max(|XT|, |XB|, 4) da origem do canhão em cada eixo, salvo arredondamento. O teste original só aceita 5 < t < 400 e 0 ≤ u ≤ 1. Em aritmética exata, p + tr pertence ao segmento da parede, logo à sua caixa. A caixa consultada tem semilado M + 401. O pixel extra cobre os arredondamentos de p e das bordas da consulta.

**Arredondamento dos determinantes.** Mesmo no limite quase paralelo é preciso justificar a poda. Fora de ±65536 nas coordenadas dos extremos, o trecho é sempre visitado. Para uma origem ou direção fora do domínio o laço percorre todas as paredes. Nesse domínio p também está em ±65536. Sejam w = início da parede − p e e = fim − início, ambos já arredondados como em JS. Use W = 131072 e L = max(1, |ex|, |ey|) da folha. As componentes de w e e estão limitadas por W e L respectivamente.

Considere os determinantes **exatos** desses vetores arredondados D = r × e, T = w × e e U = w × r. Por expansão, rT − eU = wD. Com ε = 2⁻⁵², os erros absolutos dos determinantes calculados são limitados respectivamente por 4εL, 4εWL e 4εW. Cada determinante usa dois produtos e uma subtração. Cada produto arredondado erra no máximo ε/2 vezes seu módulo e a subtração no máximo ε/2 vezes a soma dos módulos já arredondados. O fator 4 cobre inclusive subnormais pois W e L são no mínimo 1.

Ao substituir os três determinantes na identidade, cada componente do resíduo tem módulo ≤ 12εWL. Para o laço aceitar o teste é necessário |den| ≥ 10⁻⁹. Dividir por esse módulo dá erro ≤ 0,350 L. Os dois quocientes aceitos têm módulos até 400 e 1. Seu arredondamento adicional, o das subtrações que formam w e e e a expansão de cada borda somam menos de 10⁻⁸ L nesse domínio. Assim, mesmo uma interseção aceita apenas por arredondamento fica dentro da caixa da folha expandida por L. Todo ancestral a contém. Nenhuma parede descartada poderia reduzir melhor. Cada avaliação restante usa as mesmas operações e a mesma ordem da base, inclusive no retorno R1 sem acerto.

## Pouso

preparar recria d.pisos e as caixas. A cada preparo nasce também um WeakMap por desenho, com o próprio canhão como chave. O centro e as dimensões da marca dependem de parâmetros estáticos. O filtro e sua ordem são os mesmos. Mesmo quando cai um bloco o original consulta d.pisos, sem selecionar por blocos. Permanecem os comandos de caminho, recorte e pintura a cada quadro.

## Quedas

A [busca](dados/quedas.txt) registra a criação da lista vazia, a progressão inteira dos passos e os dois push com passo igual a sim.passos. No Worker o envio usa slice do sufixo e a recepção usa push na ordem. Ao trocar de simulação nasce outra lista. Cada entrada deixa de ser desenhada estritamente depois de 1,1 s, logo o término é não decrescente por índice, inclusive com empates. O cursor avança só pelo prefixo encerrado. Ele volta se o instante recuar e reinicia para outra lista. A comparação mantém divisão, desigualdade estrita e ordem de desenho. Os outros filtros, inclusive paraTras, são avaliados como antes.
