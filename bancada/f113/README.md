# F113 · Limpeza da otimizada v2.97

**NÃO PUBLICAR.** A candidata deixou hashes RGBA fora do conjunto produzido pelo original em Tudo Caro. A física passou. A redução de memória no retorno do Testar com Worker não substitui a exigência de imagem idêntica. As branches de produto foram enviadas como branches novas. A configuração do Pages e as branches anteriores foram preservadas.

| Uso | Commit |
|---|---|
| Referência de física e imagem do Felps | `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b` |
| Base da limpeza e da medição de memória | `cea94e1010d961232c3e26d91ea0de82e89781f3` |
| otimizado-2.97-b | `96a7ae80355789431e8aa210461080595112f09d` |
| pages-2.97-b, filha de d5ab872 | `2b5a2c8d552c1bfabbaa947c8ffeb6ce5e7c0ec5` |

## Alterações

| Commit | Mudança |
|---|---|
| `b827536d` | Aplicação de 77b641c, com o mesmo patch de física. A grade fina indexa os blocos por Uint32Array e continua usando Map em caixas esparsas. |
| `5039103e` | O Testar deixa de pedir marcos a cada 12 passos. O primeiro recuo pode reconstruir a simulação desde a largada. Os marcos ativos continuam disponíveis após o recuo. |
| `4331a4a3` | Encerra o Worker na saída do Testar ou ao abandonar o preparo. Recomeçar mantém a sessão. |
| `9daf0f31` | Solta as bases do Simples, as camadas do teste e o desenho 3D ao voltar. |
| `cfc4edc9` | Remove a importação de GIRO_PADRAO sem uso. |
| `84be494c` | Protege ligarPontas contra listas e pontos ausentes. |
| `22e76c4b` | Desabilita o reuso pela chave de montagem quando há Map ou Set, cujo conteúdo se perderia no JSON. |
| `5badea2e` | Propaga sInteiro nas transições. PASSA_O_S não inclui o portal, único bloco afetado pela opção. |
| `307d1853` | Invalida a sonda na restauração e aceita a ausência de documento. |
| `445a3d45` | Libera a máscara e os atlas anteriores ao preparar novamente. |
| `4a0fca9f` | Descarta as telas das miniaturas e reinicia juntos o WeakMap e a numeração. A contagem de pixels já era zerada. |
| `017d0764` | Usa o comprimento para delimitar o JSON da definição na chave da miniatura, evitando outra serialização. |
| `96a7ae80` | Cancela o preparo pendente ao testar e evita reabrir o Worker ao voltar. |

A ordem dos cálculos em ponto flutuante foi preservada. Mantivemos a contagem da latência antes da largada e o prazo de 20 s porque alterá-los pode mudar o aviso de lentidão ou a troca de motor. A distribuição não traz arena.js, mas o controlador sintético da R8c alcança a batalha e exercita a recuperação. Mantivemos esse caminho. Fracionar o preparo ocioso longo e mudar o reuso de camadas durante a edição poderia afetar a sequência de preparo, a cadência e o desenho. A limpeza dessas estruturas ficou restrita ao descarte e à invalidação.

## Física e demo

O comparador de 39535c1 foi executado por caso, com `node bancada/conferir.mjs comparar` na página e a sonda da R8c no Worker. Em **cada motor** passaram [57 casos e 2 diagnósticos de desvio](dados/fisica-por-caso/), com 6.705 e 120 resumos, respectivamente. O controle negativo de vetor próprio divergiu nos dois casos, com [o mesmo registro da v2.97](dados/controle-base.log) na [página](dados/controle-candidata.log) e no [Worker](dados/controle-worker.log). Isso preserva a leitura compartilhada da velocidade na batalha.

- Em cada motor, seis checkpoints com 30 bolinhas e 300 passos passaram com Object.is na [página](dados/checkpoint-principal.jsonl) e no [Worker](dados/checkpoint-worker.jsonl).
- Os [reinícios](dados/recomecar/) cobriram 23 pistas, três cenários e 20 repetições por motor. Foram 2.760 reinícios e 869.400 passos incluindo as corridas iniciais.
- Nos passos 17, 31 e 52 as assinaturas coincidiram [com marcos 12 e 29](dados/recuos.log) e [com primeiro recuo desde o início e segundo desde 29](dados/recuos-sem-pedido.log).
- Passaram os [cinco casos de recuperação](dados/recuperacao.jsonl), incluindo 930 impulsos de batalha, a [lista de pistas](dados/lista.jsonl) de 200, 100 e 200 blocos e as [guardas](dados/guardas.log).
- O gerador de 3210199 foi adaptado às branches novas. A comparação byte a byte dos [43 arquivos](dados/pages.txt) das duas árvores após os ganchos da demo teve diff vazio. Em dois [ensaios locais](dados/pages-ensaio.jsonl), Simples e 3D deram `9ac326d3` no passo 420 e o comparador ao vivo confirmou igualdade no passo 60.

## Memória

[132 leituras](dados/memoria.tsv) em quatro processos do Chromium 159, RTX 4090 Laptop, 1280×720, DPR 1, load1 de 8,38 a 9,99. Uma sequência por combinação de versão e motor. A pista inicial gerada com a F111 tinha 200 blocos e 200 bolinhas. Alternamos Simples e 3D em dez entradas no Testar, pausando após pelo menos 48 passos, e abrimos em sequência pistas de 40, 80, 120, 160 e 200 blocos.

A [coleta](memoria.mjs) força o coletor via CDP antes de ler Runtime.getHeapUsage e soma a página e o Worker. Heap corresponde a usedSize. A coluna de buffers usa backingStorageSize, que também inclui outros dados externos, como strings. As leituras não medem RSS nem memória de vídeo. Cada par está em MiB, de cea94e1 para 96a7ae80.

| Situação | Heap com Worker | Buffers com Worker | Heap sem Worker | Buffers sem Worker |
|---|---:|---:|---:|---:|
| 10ª entrada | 10,93 → 10,63 | 4,54 → 4,03 | 8,96 → 7,56 | 2,99 → 3,11 |
| 10ª volta | 10,19 → 5,98 | 3,74 → 1,64 | 8,22 → 6,76 | 2,99 → 3,11 |
| 5ª pista aberta | 11,56 → 7,52 | 4,35 → 2,51 | 9,70 → 6,75 | 3,59 → 3,11 |
| Depois de fechar a 5ª | 11,51 → 5,95 | 4,35 → 1,64 | 9,65 → 6,70 | 3,59 → 3,11 |

A versão anterior reteve um Worker nas dez voltas. A candidata reteve zero. Sem Worker, os buffers cresceram 121.882 bytes na décima volta. A amostragem descreve estas execuções e não permite estimar a variação entre execuções.

## Imagem

**43.899 de 43.904 comparações passaram.** A F73 reprovou cinco quadros de três casos. As câmeras efetivas, incluindo posição e zoom recebidos pelo desenho, e os estados coincidiram. Todas as variantes da candidata nos demais casos apareceram no conjunto de hashes da base no respectivo quadro e perfil.

| Bateria | Casos | Aprovadas | Comparadas |
|---|---:|---:|---:|
| R5 | 416 | 10.304 | 10.304 |
| Seis cortes por pista | 48 | 4.512 | 4.512 |
| F73 | 320 | 26.715 | 26.720 |
| Matriz | 784 | 41.531 | 41.536 |
| Arrasto adicional | | 512 | 512 |
| Checkpoints adicionais | | 1.856 | 1.856 |

A R5 inclui 912 quadros de arena sintética, 384 de janela e 2.576 de gestos de editor. Os seis cortes cobrem três câmeras seguindo uma bolinha e três junto ao piso, com tremor e queda. As [370 comparações dos pilotos](dados/pilotos/resumo.txt) passaram e ficam fora do total.

Usamos os roteiros de 3210199 em Chromium 159 com Xvfb, RTX 4090 Laptop via Vulkan e SwiftShader, DPR 1 e 2, custos internos fixos de 2 e 9 ms e candidata com e sem Worker. A base sempre usou o motor original. As [48 séries](dados/imagens/etapas.tsv) têm 51 registros de saída. Três paradas depois de hashes exclusivos foram retomadas a partir do próximo caso, preservando as provas que reprovaram.

Cada caso começou com duas tomadas do original e uma da candidata. Quando as duas bases divergiram, completamos pelo menos cinco tomadas. Para cada índice vale o conjunto de hashes SHA-256 dos bytes RGBA da base. Ausência exigiu um lote adicional de 300 tomadas no mesmo caso. Houve 15 desses lotes, incluídos nos 6.140 controles da matriz. Os [27 arquivos adicionais](dados/imagens/controles/) somam mais 378 tomadas. Isso inclui um segundo lote de 300 com barreira por quadro, 36 tomadas em cada um de dois casos com históricos variados de janelas e dois trios para recuperar 12 cópias de quadros que coincidiam no trio inicial.

### Exclusivas de Tudo Caro sem queda

Todas ocorreram na RTX com Worker a 2 ms. A coluna de pixels compara a candidata à variante mais frequente da base. Nesse confronto, a diferença máxima foi de um nível de RGB e o alfa foi idêntico. A regra de imagem não tem tolerância. Os testes não isolam a causa da divergência.

| DPR | Janela | Índice | SHA-256 da candidata, início | Reproduções na base | Base mais frequente | Pixels diferentes |
|---:|---|---:|---|---:|---|---:|
| 1 | 911×697 | 69 | `4cff04e3` | 0/641 | `8ca30014` em 640 | 298 |
| 1 | 911×697 | 72 | `0af777b5` | 0/641 | `dc3d9524` em 640 | 1 |
| 2 | 1280×720 | 3 | `3667078c` | 0/338 | `7c31f999` em 336 | 1 |
| 2 | 1280×720 | 64 | `4866cc8b` | 0/338 | `f2cdb3ff` em 338 | 4 |
| 2 | 911×697 | 72 | `6544104c` | 0/308 | `66b3c403` em 303 | 119 |

As [frequências por hash](dados/imagens/frequencias.tsv) cobrem 88 quadros com mais de um hash considerando base e candidata. A matriz numera desde zero. Validamos as [133 imagens distintas](dados/imagens/rgba/) pelo SHA-256 dos pixels descompactados. A [comparação com cada variante](dados/pixels.tsv) traz os hashes completos, o retângulo das diferenças, o máximo por canal e a quantidade de alfas diferentes. A Maratona na RTX em 1920×1080, DPR 2, a 2 ms sem Worker teve 86/305 e 101/305 para os índices 22 e 28 e passou pelo conjunto da base.

Nos [checkpoints](dados/imagens/checkpoints.tsv), numerados desde um, o Circuito Espacial na RTX, DPR 2 a 2 ms, variou nos quadros 16 e 31. A base reproduziu a candidata em 99/302 e 61/302 sem Worker e 98/302 e 251/302 com Worker.

## Conferência e reprodução

Na raiz da branch aud/f113 com o histórico do fork, [conferir.sh](conferir.sh) reconstitui os verificadores da R8c em /tmp, confere os registros, refaz o diff da demo e recalcula as tabelas e o placar. Requer Bash, Git, Python 3 com Pillow, jq e Node. A execução conferida terminou com a mensagem “Registros conferidos” e código **1** pelas cinco exclusivas. Um erro de validação antes dessa mensagem deve ser investigado separadamente. Fixamos a ordem de bytes no manifesto da demo porque o terminal e o systemd ordenavam nomes de arquivo de maneiras diferentes.

Para conferir offline no surge com a mesma reserva de carga, execute na raiz da auditoria. O diretório temporário é exclusivo desta conferência.

```bash
(
  set -eu
  t=$(mktemp -d /tmp/gude-f113-leitura.XXXXXXXX)
  trap 'find "$t" -depth -delete' EXIT
  git show 3210199:bancada/r8c/roteiros/carga.sh | sed 's/gude-r8c/gude-f113/g' > "$t/carga.sh"
  while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do sleep 10; done
  systemd-run --user --wait --pipe --collect --unit="gude-f113-leitura-$$" --working-directory="$PWD" /usr/bin/bash "$t/carga.sh" leitura bash bancada/f113/conferir.sh
)
```

A [retomada](RETOMADA.md) registra a coleta, com uma unidade pesada por vez, reserva sob flock e remoção por trap. A coleta de memória exige load1 abaixo de 10. Para uma nova campanha, use uma cópia separada da auditoria e diretório de ensaio vazio. A coleta de novas variantes não altera o resultado desta campanha.
