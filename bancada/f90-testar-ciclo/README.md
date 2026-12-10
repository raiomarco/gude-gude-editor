# O Testar libera os recursos ao voltar na v2.9

A candidata `7097c4f2e8326e740e1c99ba5ccf28b5b45966bc` é filha direta de `a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9`. O porte de `e09c23c` altera apenas `externo.js`, com 42 adições e 12 remoções.

## O que existe na base

| Problema | Estado | Fonte em a174470 |
| --- | --- | --- |
| Sombras, ladrilhos e camadas mantidos após sair | Existe | `externo.js:243`, `externo.js:425`, `externo.js:455` e `editor.js:3055` |
| Timer do aviso 3D continua ativo no editor | Existe | `externo.js:243` e `externo.js:264` |
| Reentrada rápida permite dois callbacks por quadro | Existe | `externo.js:212`, `externo.js:244` e `externo.js:384` |
| Sair no primeiro download ainda inicializa o Rapier | Existe | `externo.js:215` chama `init` antes da verificação em `externo.js:218` |

A base libera o mundo ativo em `externo.js:246`. Após o download, o fechamento é verificado pelo estado do painel, então reabrir antes da resposta pode deixar duas continuidades montarem mundos na mesma abertura.

A candidata cancela o pedido de quadro, chama a função de liberação já usada pela corrida e suspende o timer com o prazo original. Cada abertura tem uma identidade própria durante a primeira carga. Se a instanciação já começou, a próxima abertura pode reaproveitá-la.

## Compatibilidade

| Branch | Revisão | `git merge-tree --write-tree --name-only` |
| --- | --- | --- |
| `v29/diagnostico-testar` | `e3722c9` | Conflito em `externo.js` |
| `v29/reuso-editor` | `a92af8c` | Conflito em `externo.js` |
| `v29/worker-testar-a4` | `6b9c0c9` | Conflito em `externo.js` |

## Ambiente e fontes

- Chromium em janela X11, Xvfb próprio, Canvas e rasterização em software, ANGLE SwiftShader conferido pelo CDP. Escopo do Chromium com limite de 4 GiB. A coleta não acessou a RTX.
- Física com Node e os cinco arquivos `referencia-a174470*.json` de `240b787`. O lançador distribui os casos pelos processos do mesmo serviço e preserva cada caso e os resumos originais.
- O ciclo de imagem usa o relógio e as capturas RGBA da rodada em `240b787`. A câmera é observada no argumento de `desenharQuadro` e na leitura do modo Simples. No fluxo principal, o teste volta ao editor antes da reentrada e roda quadros com zoom variando depois da abertura. A reentrada na mesma tarefa é medida no roteiro do spike.
- A bateria de seis cortes vem de `66a2cea`. A variante com Worker depende de integração com uma branch que conflita. Esta rodada só compara o motor síncrono das árvores em prova.
- A medição usa o roteiro de `a732c14` numa janela de 1280 × 720, DPR 1, com GC pelo CDP e soma do PSS de `smaps_rollup` dos processos do Chromium. A árvore do spike fornece a Longa. O servidor do ensaio alarga o campo do editor para a Maratona oficial, como no spike. Essa adaptação fica no servidor da bancada.

## Provas

| Ensaio | Resultado |
| --- | --- |
| Sintaxe | `node --check externo.js` passou |
| Física | 44 de 44 assinaturas e resumos iguais |
| Testar, SwiftShader, DPR 1 e 2 | 158 de 158 quadros por DPR, incluindo entrar, sair e reentrar. Zero diferenças RGBA, de estado ou de câmera efetiva. A/A exato |
| F85, SwiftShader, DPR 1 e 2 | 744 quadros e 8 aberturas iguais a `a174470` no motor síncrono. A/A exato |
| Diagnósticos no Testar | Os cinco casos repetiram o texto, modo e retorno da base |

As 44 comparações de física foram concluídas com sucesso. A primeira expressão de contagem do lançador usou a opção errada do `rg`. O arquivo de conferência reconta as 44 saídas `IGUAL` e 44 saídas `OK`. A cópia do lançador desta auditoria usa `awk` na contagem final.

### Carga fria

O controle A/A repetiu os quatro resultados. O servidor segurou a primeira resposta do Rapier até Voltar. O download bem-sucedido usou um pedido em cada lado. Uma falha simulada usou dois pedidos por lado, incluindo a importação de conferência feita pelo roteiro.

| Cenário | Base | Candidata |
| --- | --- | --- |
| Sair durante o download e ficar no editor | Uma inicialização, zero mundos | Zero inicializações, zero mundos |
| Reentrar antes de liberar o download | Uma inicialização, dois mundos | Uma inicialização, um mundo |
| Falha de rede depois de sair | Diagnóstico atualizado no painel fechado | Painel fechado continua sem diagnóstico |
| Sair com a instanciação em andamento | Uma inicialização, zero mundos | Uma inicialização, zero mundos |

Uma abertura posterior montou um mundo quando a resposta podia ser usada.

## Memória e reentrada

Cada par usa dois processos novos do Chromium, um por revisão, alternando a ordem. A medida de memória usa o ciclo 30, após dois quadros no editor e coleta de lixo pelo CDP. A reentrada é a mediana dos ciclos 2 a 30. O A/A é a diferença absoluta entre as tomadas da base, com a mediana e o máximo informados por pista.

| Pista | Medida | Base | Candidata | A/A mediano | A/A máximo |
| --- | --- | ---: | ---: | ---: | ---: |
| Maratona | Heap JS após sair (MiB) | 44,38 | 11,52 | 0,12 | 0,12 |
| Maratona | PSS após sair (MiB) | 334,46 | 162,29 | 277,48 | 284,86 |
| Maratona | PSS liberado ao sair (MiB) | 8,58 | 176,73 | 7,57 | 8,80 |
| Maratona | Reentrada até o primeiro 3D (s) | 12,03 | 10,65 | 4,52 | 7,74 |
| Longa | Heap JS após sair (MiB) | 51,46 | 18,82 | 0,98 | 1,17 |
| Longa | PSS após sair (MiB) | 486,60 | 204,91 | 153,36 | 285,27 |
| Longa | PSS liberado ao sair (MiB) | 9,39 | 185,93 | 10,65 | 11,73 |
| Longa | Reentrada até o primeiro 3D (s) | 5,91 | 6,62 | 3,89 | 4,88 |

Na Maratona, a memória linear do Rapier ao sair ficou em 5,94 → 5,94 MiB.
Na Longa, a memória linear do Rapier ao sair ficou em 10,50 → 10,50 MiB.

Nas duas pistas, as sombras retidas passaram de 18,0 milhões de pixels a zero e o timer do aviso passou de um a zero. A reentrada na mesma tarefa passou de dois para um callback por quadro.

O tempo de reentrada ficou 0,01 s menor pela mediana das diferenças dos pares da Maratona, dentro da variação A/A.
O tempo de reentrada ficou 0,03 s menor pela mediana das diferenças dos pares da Longa, dentro da variação A/A.

O ganho no heap e na liberação de PSS dentro do mesmo processo superou o A/A nos dois percursos. O PSS absoluto após sair teve variação entre processos e a série não confirmou aceleração na reentrada.

## Reprodução

Execute a partir do repositório com as revisões locais e as refs de bancada disponíveis. Rode uma unidade por vez. Cada lançador confere `/proc/loadavg`, executa a verificação e inscrição da linha GUDE sob `flock` e retira a própria linha no `trap EXIT`. O escopo do Chromium fica dentro da rodada com Xvfb.

```bash
bash bancada/f90-testar-ciclo/roteiros/preparar-f90.sh
pasta=/tmp/gude-f90-prova
export F90_WAIT=1
"$pasta/lancar.sh" fisica-paralela "$pasta/fisica-paralela.sh"
"$pasta/lancar.sh" carga-fria "$pasta/carga-fria.sh"
"$pasta/lancar.sh" r5-ciclo env 'F90_FILTRO=^(portas|ciclo)/' "$pasta/pixels.sh"
"$pasta/lancar.sh" seis-cortes "$pasta/seis-cortes.sh"
"$pasta/lancar.sh" memoria "$pasta/medidas.sh" principal --repetir 3
```

Após as unidades de imagem, `python /tmp/gude-f90-prova/conferir-imagem.py` confere contagem, RGBA, câmera efetiva e estado. As evidências preservam os hashes quadro a quadro e os dois controles da base.
