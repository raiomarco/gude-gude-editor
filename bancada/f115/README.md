# F115 · De onde vêm os três RGBA de Tudo Caro

O desvio já existe no **ladrilho da plataforma `-4|0|0` antes de sua cópia para a tela**. A própria v2.97 produz os conteúdos de ladrilho necessários. O caminho do Worker e as mudanças de memória da F113 são dispensáveis para o fenômeno. Atribuir a diferença a uma instrução exclusiva da otimizada não se sustenta nos controles.

## Tomadas completas

Chromium 159, RTX 4090 Laptop, Vulkan, canvas e raster acelerados, viewport 911×697, custo fixo de 2 ms. A F73 numera a abertura como índice zero. Cada tomada inclui 76 imagens. Três páginas novas por grupo, com barreira a cada imagem e intervalo zero, como na F114. O teste conta os Workers que abriram. Todos estes lotes usaram w0. O verificador confronta o SHA-256 de estado e as câmeras efetivas com **ambas** as séries da F113, w0 e w1, e os bytes descompactados com a F114.

| Versão e lote | DPR 1 · 69 · 4cff04e3 | DPR 1 · 72 · 0af777b5 | DPR 2 · 72 · 6544104c |
|---|---:|---:|---:|
| Publicada cea94e1, sem | 1/600 | 1/600 | 1/600 |
| Só desenho.js da base, desenho | 0/300 | 0/300 | 0/300 |
| Só externo.js da base, externo | 0/300 | 1/300 | 1/300 |

São 2.400 tomadas completas. Os dois índices de DPR 1 compartilham uma tomada. Na publicada vieram juntos na 470 e o de DPR 2 na 185. No híbrido externo vieram nas tomadas 56 e 39, respectivamente. Houve duas novas tentativas de navegação antes de começar a fita. Consulte [as frequências, carga e MHz](dados/frequencias.tsv) e os JSONL originais em [dados](dados/). A contagem 591 nos logs de sem mede a variante mais comum de w0. A soma das ocorrências de alvos não estima a frequência durante uma partida.

Os dois híbridos são viáveis. O primeiro, 21625f2f, ainda precisa de raster.js para os imports de externo.js. A base não tem esse arquivo. O segundo, f7048de3, só admite w0 porque o controlador de d0b95ec não abre Worker. O script [hibrido.sh](hibrido.sh) reconstrói os objetos locais. A ausência em 300 por si só não separa as hipóteses.

## O que muda na imagem

Na fase dos turbos a simulação está pausada no passo 71. A câmera de 69 tem zoom 0,13 e a de 72 tem zoom 0,04. A [sonda](sonda.py) registra a matriz de cada cópia, o quadro de criação do ladrilho e a ordem. Lê os pixels das fontes depois do fim da fita. Em DPR 1, o ladrilho nasce em 69 e é reutilizado em 72. Em DPR 2 nasce em 72. São 512 pixels úteis em escala 1/16, quatro de borda em cada lado e 8.192 unidades de mundo em cada eixo. O conteúdo mais frequente é 650238db nos dois DPRs.

Na tomada 56 de externo, mudou só uma das sete fontes lidas. Na 39 do DPR 2 mudou só uma das 18. Em ambos foi a mesma chave. Na [contraprova de troca](trocar.py), depois da fita da base, repetimos a cena original e substituímos apenas os bytes desse ladrilho, verificando o SHA-256 na transferência. O controle com o original repetiu a imagem da fita em todas as páginas. Cada uma das três páginas reproduziu o mesmo resultado com cada fonte.

| Fonte de 520×520 | DPR 1 · 69 | DPR 1 · 72 | DPR 2 · 72 |
|---|---|---|---|
| 650238db | 8ca30014 | dc3d9524 | 66b3c403 |
| bb364a91 | **4cff04e3** | **0af777b5** | fbadc2d8 |
| a7b3db1a | becebeb7 | **0af777b5** | f7e1a3e9 |
| f27314c2 | 3c037cf8 | 852aeda0 | **6544104c** |
| eeaf556e | 3c037cf8 | e49b61a2 | 8dfeba9f |

O ladrilho é uma superfície intermediária. No zoom em movimento, `desenharLadrilhos` usa níveis de menor detalhe e `copiarLadrilho` usa `drawImage` com uma margem. A projeção e a filtragem de uma mesma fonte em escalas diferentes explicam por que uma variante pode aparecer com centenas de pixels no 69 e com um só no 72. A F113 mediu 298, 1 e 119 pixels contra a imagem mais frequente, até um nível RGB e alfa idêntico. A diferença já existe antes de desenhar as bolinhas e independe do atlas delas.

## O que o diff permite concluir

Em cea94e1, `desenho.js` usa índice espacial preservando a ordem das peças e reutiliza um Path2D do piso em `desenharPlataforma`. A base reconstrói o caminho corrente. Na RTX a sonda de cobertura deu falso. Isso desativa os lotes de pontas, o recorte da cópia e o atlas parcial reservados ao raster de software. A limpeza de superfície do Worker só se aplica no passo zero. A fita não usa a previsão de `motor.adiantar()`. Em w0 nem há motor assíncrono.

Em [barreiras.tsv.gz](sondas/barreiras.tsv.gz), fizemos uma leitura de 1×1 após cada operação de pintura numa repintura separada, para forçar uma fronteira de rasterização. A ordem de métodos, superfícies e composições coincidiu em 917 operações no DPR 1 e 918 no DPR 2. Isso não compara os argumentos de todos os caminhos. A sequência inclui textura, sombras, composição da rampa com darken, destination-in e multiply e o acabamento das paredes. Em **1.835/1.835** posições houve um hash de ladrilho comum. Só em duas as frequências diferiram, ambas em stroke com darken e variação na base. Nenhuma leitura isolada levou aos alvos.

A explicação compatível com as observações é uma diferença de arredondamento na composição acelerada concorrente do ladrilho. Os trios mostram variantes em pares de páginas na mesma iteração. A ordem entre páginas e as fronteiras internas de lotes da GPU não foram registradas. Os dados não identificam uma chamada específica do Skia ou do driver nem provam que uma alteração no cache de caminhos resolve o problema.

## A própria v2.97 reproduz os três alvos

**A evidência decisiva está em [busca](sondas/busca/).** A referência servida foi d0b95ec, sem Worker. Depois da fita de 76 imagens, [inteiro.py](inteiro.py) restaura o descritor de desenho anterior ao quadro de interesse, incluindo o mapa dos ladrilhos e as listas de telas. Usa a mesma simulação pausada no passo 71, instante, fração, custo, câmera e argumentos do desenho. Chama a função inteira da v2.97, incluindo seleção, geração e cópia dos ladrilhos. A sonda não fornece a ela pixels da otimizada, não escolhe o conteúdo do ladrilho e não força leituras no meio da pintura. O controle de repintura inicial coincidiu com a fita em cada página.

No DPR 1, cada repetição refaz o quadro 69. Se o resultado mudar em relação ao controle, segue com o próprio desenho até o 72, incluindo 70 e 71. No DPR 2 cada repetição refaz o 72. A barreira após cada repetição alinha as três páginas. No lote busca há parada no primeiro acerto. Os números são contagens da busca, impróprias para estimar taxa em uso real.

| Lote de repintura inteira | 69 em DPR 1 | Continuações até 72 em DPR 1 | 72 em DPR 2 |
|---|---:|---:|---:|
| inteiro | 0/1.800 | 0/12 | 0/1.800 |
| busca | **1/2.028** | **1/28** | **1/4.842** |

- Na repetição 676, página 2 em DPR 1, a própria v2.97 gerou bb364a91. O resultado em sequência foi **4cff04e3**, 9d213b15, 44202e44 e **0af777b5**. Os dois intermediários repetiram a referência. A página 3 deu 3c037cf8 e e49b61a2, o mesmo par que acompanhou o alvo na F113, na F114 e na tomada 470 de sem.
- Na repetição 1.614, página 2 em DPR 2, gerou f27314c2 e **6544104c**. A página 1 fez 5a2f4de9 e a 3 fez 66b3c403. A variante 5a2f4de9 acompanhou o alvo também na F113, na F114 e nos lotes sem e externo.
- Os três SHA-256 e os bytes RGBA descompactados são idênticos aos da F114. [alvos.py](alvos.py) verifica a origem, as repetições e as imagens que as acompanharam. [analise.py](analise.py) confronta os bytes com os de 687614e.

As sondas anteriores servem para isolar o mecanismo. Em repbase e repopt só o ladrilho central foi repintado 900 vezes por DPR. Em vizinho, pintou-se também o vizinho anterior na ordem da fita. A v2.97 então produziu bb364a91 em 3/1.800 repinturas de DPR 1. Nesses três lotes, recompôs-se o quadro só na primeira ocorrência de cada fonte por página. A [tabela](sondas/repinturas.tsv.gz) separa essas repinturas e a troca artificial das repetições de desenho inteiro. O piloto inicial serve apenas para conferir o roteiro.

## Veredito

**Manter cea94e1 no ar.** A própria v2.97 compôs os três resultados possíveis no mesmo caso. A correção é ampliar a coleta de referência com repinturas do estado pausado em trios, guardando os hashes das fontes e os RGBA. A tolerância permanece zero.

**Dispensar a -c para este desvio.** A proposta mínima de software seria restringir o Path2D do piso ao raster de cobertura. O protótipo local 0723b3ff sobre cea94e1, reconstruível por [piso.sh](piso.sh), foi descartado antes de medir. A v2.97 já usa o caminho corrente proposto e mesmo assim produz os alvos. Não há justificativa para retirar o ganho nem para criar ou publicar um commit de produto. Não houve nova matriz RTX Worker de candidata.

**A -b permanece em 96a7ae8, sem publicação.** A F114 cobriu os dois alvos de 1280×720. A F115 demonstra que os três restantes de 911×697 são reproduzíveis pelo desenho original. A prova nova foi feita por repintura depois da fita. Ela não modifica a contagem de 0/2.159 e 0/1.826 das navegações originais. A liderança deve decidir se admite esse método para a regra de imagem antes de dar a -b por liberada. Nenhuma mudança no Pages.

## Conferência

Na raiz de aud/f115 com o histórico local do fork, [verificar.sh](verificar.sh) recria os dois objetos dos híbridos, confere as séries da F113, recalcula as tabelas de frequências, fontes, controles, repinturas e barreiras, verifica os RGBA guardados e exige os três resultados da busca. A tabela auxiliar de sensibilidade foi calculada por [sensibilidade.py](sensibilidade.py) antes da limpeza. Sua regeneração requer os RGBA intermediários de uma nova varredura. Guardamos os hashes desses intermediários e os bytes das fontes de interesse.

```bash
while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do sleep 10; done
systemd-run --user --unit="gude-f115-leitura-$$" --collect --wait --pipe --working-directory="$PWD" /usr/bin/bash "$PWD/bancada/f115/carga.sh" leitura bash bancada/f115/verificar.sh
```

Para uma nova coleta da busca, use uma pasta própria. A mesma variante pode precisar de outra quantidade de repetições. O verificador de alvos é específico da coleta arquivada.

```bash
t=$(mktemp -d /tmp/gude-f115.XXXXXXXX)
PARAR=1 INTEIRO=2400 SONDA=1 bash bancada/f115/lancar.sh "$t" busca 0 3 d0b95ec
```

Os registros de carga e MHz ficam nos logs de cada unidade e nos controles de tomada. As iterações internas das sondas não têm medidas de carga individuais. A [retomada](RETOMADA.md) contém a cronologia e os comandos das etapas.
