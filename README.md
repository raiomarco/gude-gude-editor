# GUDE GUDE · Comparação do editor

Demonstração não oficial do fork do editor de pistas, com as duas versões na v2.95. O seletor usa as quatro pistas oficiais do editor, com opções de 200 ou 1.000 bolinhas. A semente é sempre `123456789`.

- **Um de cada vez** é o modo padrão. O original roda sozinho por 8 segundos. Seu iframe é removido antes da abertura do otimizado, que mede no mesmo espaço por mais 8 segundos. A tabela e as barras de FPS usam a largada e o último passo assinado que as duas versões completaram dentro do prazo.
- **Ao vivo** mostra os dois testes lado a lado com largada simultânea. Os dois iframes dividem a thread principal da aba. Use este modo para acompanhar as corridas.
Por padrão, as duas cópias executam o Testar na thread principal. A opção **Worker no otimizado** muda o motor de física desse lado.

A tabela informa FPS, tempo de trabalho no callback de cada quadro (média e p95), percentual de tempo real, duração do trecho e assinatura. 100% de tempo real equivale a 60 passos por segundo. O Worker calcula a assinatura no passo exato. Uma divergência nas assinaturas descarta a medição. Com **Worker no otimizado**, a assinatura desse lado é calculada dentro do Worker, enquanto o original a calcula na thread principal, dentro do tempo de cada quadro. Essa diferença favorece um pouco o otimizado na comparação de tempo, sem mudar o desenho nem a física. Para comparar só o tempo, use as duas cópias na thread principal. Trocar de aba ou redimensionar a janela durante a medição pede uma nova rodada.

## Rodar localmente

No checkout de `pages-2.95`, rode o servidor local.

```sh
python3 -m http.server 48726 --bind 127.0.0.1
```

Abra `http://127.0.0.1:48726/`. Para a bancada automatizada, aponte `PLAYWRIGHT_MODULE` para a instalação local de Playwright e passe o endereço acima para `node bancada/pages.mjs`. O teste roda a Maratona com 1.000 bolinhas em simples e 3D e confere a largada e as assinaturas de **Ao vivo**.

## Versões e prova de equivalência

A estrutura e os ganchos vêm de `pages-2.9` em `100c702c0fc5bfca66d068f946a893397e9dc7a8`.

- `original/` usa a v2.95 em `b340a533a79563364de8735aaa85bf66395daf67` com o [gancho do Testar](bancada/gancho-original-v2.95.diff).
- `otimizado/` usa `5299be87ce43086fd786c780f135676cb8c8be94` com os [ganchos do Testar e do Worker](bancada/gancho-otimizado-v2.95.diff).

Na [matriz da R6c-2](https://github.com/raiomarco/gude-gude-editor/tree/0807e466e98b7b6a2d3e31504d0e0b7629562afb/bancada/r6c2), as provas de física cobriram 44 casos e 6 sondas por motor. O Recomeçar passou em 1.380 repetições por motor em 23 pistas. Com o [resultado da R6c-3](https://github.com/raiomarco/gude-gude-editor/tree/c14c1a4897a33806fbbc6a9c4b9b86b9d68a5740/bancada/r6c3), a F73 passou em 320 aberturas e 26.400 quadros posteriores. Também passaram os seis cortes (4.464 quadros), R5 (5.920), checkpoints (1.856) e arrasto (512).

Quando a própria base variou, cada hash RGBA da candidata teve de aparecer na base no mesmo quadro e perfil, com a mesma câmera. A tabela mostra as frequências dos conjuntos que resolveram as divergências na RTX.

| Caso | Tomadas da base | Prefixo do SHA-256 RGBA e ocorrências |
| --- | ---: | --- |
| Maratona, 911 × 697, primeiro quadro 3D | 1.066 | `0f05a1db` 1.052 · `9bbd1340` 6 · `6d60dedf` 2 · `e044b225` 3 · `86eda7e1` 3 |
| Maratona com queda, 1.920 × 1.080, abertura | 4.835 | `f983f813` 4.816 · `ff4d4710` 18 · `1709cc59` 1 |
| Tudo Caro com queda, primeiro quadro 3D | 632 | `10872fa6` 583 · `807b5f50` 33 · `1652b3e6` 9 · `91bce4a9` 5 · `b0b350ff` 2 |
| Circuito Espacial, checkpoint no quadro 31 | 632 | `8c93400a` 375 · `4293f1c0` 257 |

Na abertura da Maratona com DPR 2, sem Worker e custo de 2 ms, a base produziu `1709cc59…` em uma das 300 tomadas com uma espera ocupada de 35,30 ms injetada pelo servidor de teste. Os 90 quadros seguintes coincidiram com a candidata. A candidata intacta repetiu `f983f813…` 296 vezes e `ff4d4710…` quatro vezes nos 300 retestes da R6c-3. A espera só existe na bancada.

[Conjunto de 911 × 697](https://github.com/raiomarco/gude-gude-editor/blob/0807e466e98b7b6a2d3e31504d0e0b7629562afb/bancada/r6c2/evidencias/tempo/conjunto-base.json) · [Conjuntos finais](https://github.com/raiomarco/gude-gude-editor/blob/c14c1a4897a33806fbbc6a9c4b9b86b9d68a5740/bancada/r6c3/evidencias/conjuntos.tsv) · [Frequências da R6c-3](https://github.com/raiomarco/gude-gude-editor/blob/c14c1a4897a33806fbbc6a9c4b9b86b9d68a5740/bancada/r6c3/evidencias/frequencias.tsv)
