# F93 · Recomeçar e preparo da pista no Worker

A referência de produto é `5962194110a50d59a8161118c8683b69fc7222bc`. A referência de publicação é `760717b9694c11b7b8f00cbdf0aa2b7c4cb1dba1`. A execução usou o fork `raiomarco/gude-gude-editor`.

## Snapshot do mundo vazio

O commit `d7845d3c0e86bcc5c962906c816b25a7c395f6bb` altera quatro arquivos (+65/−14). O Testar fotografa o mundo antes das bolinhas e recupera os corpos cinemáticos e colisores pelos handles. Os objetos mutáveis de cada corrida são reconstruídos. A foto é descartada ao sair ou ao trocar a pista ou o ajuste. A guarda de 4.096 paredes e postes exclui pistas pequenas: a tomada exploratória mostrou ganho dentro do A/A ou regressão no Circuito Espacial.

O tempo inclui o clique em Recomeçar e termina quando o primeiro quadro com bolinhas novas acaba de ser desenhado. Cada linha tem nove trios alternados A/B/A e A/A com 1.000 bolinhas. Cada tomada descarta o primeiro Recomeçar e usa a mediana dos três seguintes. O ganho é a mediana da diferença entre a média dos dois controles de cada trio e a candidata. O A/A é a mediana da diferença absoluta entre os controles. Tanto a RTX quanto o SwiftShader foram confirmados via CDP em janela Xvfb. A CPU da página foi limitada em 4× pelo CDP. O Worker manteve o agendamento habitual do Chromium.

| Perfil | Pista | Worker | Base (ms) | Candidata (ms) | Ganho pareado (ms) | A/A (ms) | Pares acima do A/A |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | Maratona | Não | 84,2 | 51,2 | 25,5 | 16,2 | 5/9 |
| A | Maratona | Sim | 34,4 | 34,4 | 0,6 | 1,6 | 3/9 |
| A | Tudo Caro | Não | 91,0 | 52,9 | 37,5 | 6,3 | 9/9 |
| A | Tudo Caro | Sim | 61,7 | 35,4 | 19,9 | 9,9 | 7/9 |
| A | Circuito Espacial | Não | 17,9 | 19,2 | -1,6 | 1,8 | 1/9 |
| A | Circuito Espacial | Sim | 16,5 | 16,1 | 0,4 | 0,6 | 3/9 |
| B | Maratona | Não | 82,0 | 56,9 | 21,5 | 9,8 | 7/9 |
| B | Maratona | Sim | 64,9 | 72,6 | -1,4 | 5,4 | 1/9 |
| B | Tudo Caro | Não | 134,4 | 97,9 | 40,6 | 16,5 | 8/9 |
| B | Tudo Caro | Sim | 99,7 | 103,1 | 10,7 | 29,7 | 1/9 |
| B | Circuito Espacial | Não | 38,3 | 46,3 | -8,7 | 6,6 | 0/9 |
| B | Circuito Espacial | Sim | 49,9 | 50,2 | -0,5 | 4,6 | 1/9 |

As tomadas do Circuito Espacial usaram o protótipo sem o limite de tamanho. A prova de paridade usa o limite de produção. Ganhos acima do A/A apareceram nas duas pistas grandes e nos dois rasters no motor principal, e na Tudo Caro com Worker na RTX. A Maratona com Worker e a Tudo Caro com Worker em software ficaram dentro do A/A.

O protótipo em Node reproduziu os primeiros 300 passos e restaurou bytes idênticos na Maratona, Tudo Caro, Circuito Espacial e Botão e Porta. A foto vazia mediu 2.352.850 bytes na Maratona e 4.039.298 bytes em Tudo Caro.

[Tempos RTX](evidencias/snapshot-a.jsonl.gz) · [Tempos SwiftShader](evidencias/snapshot-b.jsonl.gz) · [Protótipo Node](evidencias/prototipo.log)

## Preparo ocioso no Worker

O commit `ad3970fbfad830a624c7cbb2f41cfcb91eff49da` altera quatro arquivos (+43/−6). Quando o editor está ocioso, envia a pista montada ao Worker. A abertura reutiliza essa cópia se a revisão é a mesma. A página mantém o preparo para checkpoints e fallback. O Worker recebe semente e parâmetros de corrida somente na abertura.

A fita abre a pista com a mesma função que recebe os códigos decodificados, espera dois segundos no editor, clica Testar e clica Largar assim que o botão habilita. Mede até o primeiro quadro desenhado com a corrida largada. A Maratona tem 276 blocos e 51.950 px de altura. A fita abre sua definição diretamente e aumenta o limite do campo do editor de 32.000 para 64.000 px. A comparação usa a mesma fita e os mesmos nove trios alternados nos dois lados.

| Perfil | Pista | Base (ms) | Candidata (ms) | Ganho pareado (ms) | A/A (ms) | Pares acima do A/A |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | Maratona | 323,7 | 133,2 | 186,1 | 22,2 | 9/9 |
| A | Tudo Caro | 397,3 | 165,2 | 230,1 | 21,7 | 9/9 |
| A | Circuito Espacial | 91,4 | 68,5 | 22,6 | 10,0 | 9/9 |
| B | Maratona | 706,1 | 658,3 | 14,4 | 56,6 | 4/9 |
| B | Tudo Caro | 870,4 | 893,6 | −2,6 | 74,5 | 1/9 |
| B | Circuito Espacial | 165,4 | 170,2 | −3,7 | 14,5 | 1/9 |

O ganho passou do A/A na RTX nas três pistas. As diferenças ficaram dentro do A/A em SwiftShader. A candidata dessa medição contém apenas o preparo ocioso, para isolar a contribuição do segundo commit.

[Tempos RTX](evidencias/preparo-a.jsonl.gz) · [Tempos SwiftShader](evidencias/preparo-b.jsonl.gz)

## Conferidor de física

`bancada/conferir.mjs` de `240b787` passou 44/44 em `5962194` e 44/44 em `ad3970f` com os mesmos cinco arquivos de referência. A comparação inclui os casos de estresse, checkpoint e queda da bateria v2.9. O roteiro divide as referências em cenários e preserva as assinaturas individuais dos dois lados.

[Base 44/44](evidencias/fisica-base.log) · [Candidata 44/44](evidencias/fisica-ad3970f.log)

## Recomeçar

Quatro pistas oficiais, nove pistas de teste e nove pistas de estresse repetiram os 300 primeiros passos em 132 combinações de pista, motor e cenário. Cada combinação teve uma abertura inicial e 20 reinícios. O início usa 200 bolinhas. O checkpoint usa 30. O ajuste muda o atrito e os quiques da parede e dos postes. O Worker recebeu uma pista preparada em ociosidade antes de abrir a primeira rodada.

| Motor | Pistas | Cenários | Reinícios | Passos iguais |
| --- | ---: | ---: | ---: | ---: |
| Principal | 22 | 66 | 1.320 | 415.800/415.800 |
| Worker | 22 | 66 | 1.320 | 415.800/415.800 |

Os estados do passo 0 também coincidiram. A fita usa `Object.is` para comparar poses, posições e velocidades lineares e angulares, tempos e estados das peças na simulação real. Nas seis pistas acima da guarda, houve 61 restaurações e duas capturas por motor e pista. O segundo snapshot é criado após a mudança de ajuste. Nas demais, houve zero capturas.

[Registros por pista e cenário](evidencias/recomecar.jsonl) · [Resumo](evidencias/recomecar-resumo.json)

## Abertura, edição e fallback

A fita em Chromium abriu o Circuito Espacial após a confirmação do preparo no Worker. O pedido de abertura continha a semente e reutilizou a cópia já entregue. Em seguida, editou a pista duas vezes enquanto havia um callback ocioso pendente e abriu o Testar antes de soltá-lo. A abertura recebeu a pista da última edição, com 26 blocos, e o callback antigo não enviou a edição intermediária. Ao abortar o módulo do Worker, Testar e Recomeçar terminaram com o motor principal.

[Mensagens do fluxo](evidencias/fluxo-unidade.log)

## Pico de memória do snapshot

Cada tomada de Node abriu 30 corridas com 1.000 bolinhas em um processo novo, alternando a ordem entre base e candidata. A tabela mostra a mediana do pico de RSS informado pelo sistema nas três tomadas de cada revisão por pista. O pico inclui o WASM do Rapier e seu alocador. A coluna de bytes mede diretamente a cópia vazia guardada.

| Pista | Pico RSS base (MiB) | Pico RSS candidata (MiB) | Snapshot vazio (MiB) | Liberado ao limpar (MiB de ArrayBuffer) |
| --- | ---: | ---: | ---: | ---: |
| Maratona | 308,62 | 233,18 | 2,24 | 2,24 |
| Tudo Caro | 379,29 | 319,54 | 3,85 | 3,85 |
| Circuito Espacial | 127,98 | 127,09 | 0,00 | 0,00 |

[Tomadas de memória](evidencias/memoria-unidade.log)

## Seis cortes

A fita da F85 compara `ad3970f` e `5962194` com a câmera efetivamente usada em cada quadro. Em cada combinação, três cortes seguem bolinhas e três usam câmera parada. O corte atravessa o tremor e a queda. A base e o A/A produziram os mesmos hashes em toda a bateria. A candidata repetiu o RGBA, as poses e a física.

| Raster | Sem Worker | Com Worker | Cortes |
| --- | ---: | ---: | ---: |
| RTX | 744/744 | 744/744 | 96 |
| SwiftShader | 744/744 | 744/744 | 96 |

[Resumo por raster, Worker e custo](evidencias/cortes-resumo.txt)

## F73 na RTX

Os quatro perfis RTX fecharam 160 aberturas e 13.200/13.200 quadros. Cada perfil cobriu os cinco tamanhos, a Maratona e Tudo Caro, com e sem cortes, em DPR 1 e 2. Os casos e as contagens coincidiram com a matriz `c31d9cb`.

Na Maratona em 1.280 × 720, DPR 1, Worker e custo de 9 ms, os três primeiros quadros de porteira da candidata saíram do conjunto inicial. As câmeras, poses, física e agenda de cortes coincidiram. A 92ª tomada extra de `5962194` reproduziu os três hashes. Em cada um desses quadros, o hash comum apareceu 93 vezes e o hash da candidata apareceu uma vez. Os demais quadros da tomada foram iguais. As comparações com e sem Worker usaram contextos independentes. Depois da primeira série, o roteiro rodou até dois casos por vez sob o mesmo escopo de Chromium e manteve a ordem base, A/A e candidata dentro de cada caso.

[Hashes e frequências](evidencias/f73-rtx-variantes.jsonl) · [Tomadas RTX com Worker e custo de 9 ms](evidencias/f73-rtx-w1-9.jsonl.gz)

## F73 em SwiftShader

Os quatro perfis em software fecharam 160 aberturas e 13.200/13.200 quadros, com A/A exato. O total dos dois rasters foi de 320 aberturas e 26.400 quadros de corrida. O roteiro conferiu câmera efetiva, estado, poses, agenda de cortes e o conjunto RGBA da base, com os cinco tamanhos e os 40 casos esperados por combinação de raster, Worker e custo.

[Resumo da matriz completa](evidencias/f73-resumo.txt)

## R5

A bateria passou 5.920/5.920 quadros. Foram 15 casos e 370 quadros por combinação de raster, DPR, Worker e custo. As cenas com motor Worker testam sua passagem de quadros. As cenas de editor e as simulações diretas da bancada são executadas também na página com a opção Worker ligada. A prova conferiu câmera efetiva, estado e RGBA. Os hashes variáveis de cada controle ficam nos JSONL da tomada correspondente.

[Resumo R5](evidencias/r5-resumo.txt)

## Checkpoints visuais

Os 64 casos fecharam em 1.856/1.856 quadros, com 928 em cada raster. A fita cobre Circuito Espacial, Maratona e Tudo Caro, os dois DPRs, com e sem Worker e a 2 e 9 ms. Confere câmera efetiva, poses e RGBA na abertura, na troca de bandeira, no Recomeçar e nos quadros depois da largada.

[Resumo dos checkpoints visuais](evidencias/checkpoints-resumo.txt)

## Arrasto do editor

Os 32 casos fecharam em 512/512 quadros, 128 por combinação de raster e configuração de Worker. A fita arrasta canhões em Canhões Cruzados e Canhões 16, nos dois DPRs e a 2 e 9 ms. Câmera, estado das peças, avisos e RGBA coincidiram nos dois rasters.

[Resumo do arrasto](evidencias/arrasto-resumo.txt)

## Demo e promoção

A demo local em janela Xvfb passou em Simples, 3D e Ao vivo. Com ou sem Worker no otimizado, original e candidata tiveram a assinatura `c8c55954` no passo 420 da Maratona com 1.000 bolinhas. Ao vivo, as assinaturas coincidiram no passo 60.

| Ref | SHA confirmado no fork |
| --- | --- |
| `otimizado-2.9-antes-f93` | `5962194110a50d59a8161118c8683b69fc7222bc` |
| `pages-2.9-antes-f93` | `760717b9694c11b7b8f00cbdf0aa2b7c4cb1dba1` |
| `otimizado-2.9` | `ad3970fbfad830a624c7cbb2f41cfcb91eff49da` |
| `pages-2.9` | `100c702c0fc5bfca66d068f946a893397e9dc7a8` |

Os backups foram publicados e conferidos antes dos dois avanços por fast-forward. A atualização da demo altera seis arquivos (+109/−20), mantém a coleta de assinaturas e cita o SHA `ad3970f` no README.

[Fumaça da demo](evidencias/pages-smoke-unidade.log) · [Backups](evidencias/backup-readback.tsv) · [Avanços](evidencias/promocao-readback.tsv)

O GitHub marcou o build de `100c702` como concluído em 11/12/2026 às 09h35min16s em Maceió. A raiz HTML, o README e os cinco módulos atualizados foram baixados da origem pública. Os sete arquivos correspondiam byte a byte aos blobs do commit `100c702`. O README servido cita `ad3970f`.

[Build](evidencias/pages-build.json) · [SHA-256 dos arquivos servidos](evidencias/pages-http.tsv) · [Pages](https://raiomarco.github.io/gude-gude-editor/)
