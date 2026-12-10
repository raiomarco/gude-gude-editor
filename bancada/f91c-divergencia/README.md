# F91c · A base também produziu a variante do quadro 31 com Worker

RTX 4090 Laptop no surge em 10/12/2026. Chromium 159.0.8154.58 em janela X11 no Xvfb, ANGLE NVIDIA Vulkan 1.4.357, driver 620.85.02. O CDP confirmou Canvas 2D, rasterização e composição acelerados antes da série e em cada tomada. A sonda também conferiu a leitura de um pixel em Canvas 2D com e sem leitura frequente. [Perfil e leitura](evidencias/perfil.log)

## Reprodução

Cima1, 1.280 × 720 CSS, DPR 2, 3D, Worker ativo e custo dos encontros fixado em 2 ms. Cada página nova executou os 43 quadros da fita original. A ordem foi base–candidata nos pares ímpares e candidata–base nos pares pares, em um só Chromium. Todas as câmeras, fases, índices de checkpoint e contagens de passos coincidiram com a fita histórica, quadro a quadro.

| Versão | `4293f1c0…` | `8c93400a…` | Outros no quadro 31 |
| --- | ---: | ---: | ---: |
| Base otimizada `fbe8957` | 30/30 | 0/30 | 0/30 |
| Candidata `b514e0a` | 30/30 | 0/30 | 0/30 |

Em uma tomada da base, o quadro 16 (`bandeira/1`, zero passos) produziu `5da7aa93…`. O histórico traz `bed80d47…` para esse quadro. A variante ocorreu em outro checkpoint e é diferente do desvio original. Nas outras 59 tomadas, os 43 hashes coincidiram com a referência histórica da base. [Tomadas](evidencias/repro.jsonl.gz) · [Contagens](evidencias/repro-resumo.jsonl) · [Desvio original](../f91-checkpoint-grades/rtx/checkpoints/divergencia.json)

A rodada original fixou o processo Node na CPU 28. A reprodução repetida manteve a afinidade padrão, com as mesmas flags do Chromium e a mesma fita. A regra da bancada ainda exige encontrar a variante do quadro 31 na base para liberar a candidata por equivalência.

## Série ampliada

O navegador executou a mesma fita da abertura até o quadro 31, incluindo todas as leituras RGBA dos quadros anteriores. Foram 300 tomadas da base e, a cada dez, uma da candidata, em páginas novas no mesmo Chromium. Nos 10.230 quadros da série, a câmera, a fase, o checkpoint, os passos e o RGBA coincidiram com a base histórica. [Tomadas](evidencias/base.jsonl.gz) · [Contagens](evidencias/base-resumo.jsonl)

| Versão | `4293f1c0…` | `8c93400a…` | Outros no quadro 31 |
| --- | ---: | ---: | ---: |
| Base otimizada `fbe8957` | 300/300 | 0/300 | 0/300 |
| Candidata `b514e0a` | 30/30 | 0/30 | 0/30 |

Nas duas séries sem sonda, a frequência de qualquer variante até o quadro 31 foi 1/330 na base (quadro 16) e 0/60 na candidata. O quadro 31 permaneceu estável nessas duas séries.

## Repetição da sequência original

Com o Node fixado na CPU 28 por `taskset`, a sequência original executou as nove combinações anteriores de Cima1, em base/base/candidata, antes do trio com Worker, DPR 2 e custo de 2 ms. O quadro 31 da base saiu `4293f1c0…` nas duas tomadas, e a candidata voltou a dar `8c93400a…`. Os outros 42 quadros do trio coincidiram com a referência. Na combinação imediatamente anterior, com o Worker desligado e todo o resto igual, as três tomadas deram `8c93400a…` no quadro 31. As duas bases históricas sem Worker em `e7ced43` já tinham esse mesmo hash. [Sequência completa](evidencias/historico.jsonl.gz) · [Contagens do trio](evidencias/historico-resumo.jsonl)

O controle repetiu o mesmo prelúdio e trocou somente a terceira tomada do trio com Worker por outra da base. Os hashes foram `4293f1c0…`, `4293f1c0…` e `8c93400a…`, nos três casos com o mesmo SHA de base, mesma câmera efetiva, mesmo checkpoint e zero passos. Os outros 42 quadros também coincidiram com a base histórica. A variante aparece na base no caso exato da falha. [Controle com três bases](evidencias/terceira-base.jsonl.gz) · [Contagens do controle](evidencias/terceira-base-resumo.jsonl)

As 396 tomadas novas com Worker e sem sonda ficaram assim. A execução original de `e7ced43` fica fora destes totais.

| Condição | Versão | `4293f1c0…` | `8c93400a…` | Outros no quadro 31 |
| --- | --- | ---: | ---: | ---: |
| Caso isolado, afinidade padrão | Base | 330/330 | 0/330 | 0/330 |
| Caso isolado, afinidade padrão | Candidata | 60/60 | 0/60 | 0/60 |
| Sequência original, CPU 28 | Base | 4/5 | 1/5 | 0/5 |
| Sequência original, CPU 28 | Candidata | 0/1 | 1/1 | 0/1 |

As duas primeiras tomadas de cada trio deram o hash de referência. A terceira posição reproduziu a variante uma vez por versão. Essas contagens descrevem a sequência executada, com amostras pequenas nos dois trios.

## Canvas e retrato do Worker

A sonda completa capturou as 1.726 chamadas do Canvas, incluindo cópia e leitura, no quadro 31. As três tomadas tiveram a mesma sequência e o mesmo retrato `sim`, com posição e ordem das 30 bolinhas iguais. A ordem observada foi clique → opções → `pronto` → RAF → `desenharQuadro`. O `clearRect` ocorreu no quadro 31 em todas. Nos quadros 18 a 20, o histórico de limpeza variou entre tomadas conforme a espera do Worker, inclusive entre as duas tomadas da base. O roteiro chama o RAF manualmente após publicar `sim` e habilitar Largar. [Resumo da sonda](evidencias/sonda-resumo.json) · [Tomadas](evidencias/sonda.jsonl.gz) · [Chamadas e retratos](evidencias/canvas-e-sim.tar.gz)

As duas sondas mudaram o resultado da terceira tomada para `4293f1c0…`. A captura leve confirmou que o raster de cobertura estava desligado. Em uma tomada da base com Worker desligado, os bytes lidos produziram `8c93400a…`, o mesmo SHA-256 da variante observada com Worker. A comparação bruta encontrou 12 pixels diferentes no contorno da plaquinha do checkpoint ativo, de (1267, 596) a (1317, 637) na tela física. Cada canal alterado variou um único nível em RGB e o alfa ficou igual. Na câmera do teste, a base do mastro fica em (640, 360) CSS, e a plaquinha ocupa (634, 298) a (658, 320) CSS antes do traço. [Tomadas leves com Worker](evidencias/sonda-leve.jsonl.gz) · [Tomada sem Worker](evidencias/rgba-sem-worker.jsonl.gz) · [Diferença por pixel](evidencias/rgba-diferenca.json) · [RGBA de referência](evidencias/rgba-referencia.bin.gz) · [RGBA da variante](evidencias/rgba-variante.bin.gz)

O controle com três bases localiza o desvio na execução do raster acelerado. A localização e a diferença de um nível são compatíveis com arredondamento na composição da borda, como na F73b. O ponto interno do raster e o efeito isolado da afinidade de CPU continuam sem confirmação. O `teste-worker.js` do caso continua chamando `criarSimulacao` nos dois SHAs. A liderança fica com o aceite da F91 otimizada. A branch de correção e a matriz de reteste da correção não se aplicam ao veredito de ambiente.

## PR v2.9

A ref `v29/checkpoint-grades` (`ff9bc63`, base `a174470`) tem Testar síncrono. O mesmo callback monta o mundo, usa as grades para escolher os lugares, coloca as bolinhas e só então publica `teste.sim`. O RAF não passa por um retrato intermediário e esse código não tem o caminho `pronto` do Worker. O desenho da bandeira coincide com o da sua base.

A prova de largada comparou os três checkpoints de Cima1 com 30 bolinhas, semente 123456789 e zero passos. Na v2.9 e na otimizada, cada candidata reproduziu as posições ordenadas, a translação dos corpos, a assinatura da física e o SHA-256 do snapshot completo do mundo Rapier da sua base. Isso confirma que a ordem das operações no PR v2.9 preserva o estado inicial. A rodada anterior na RTX passou em 432/432 quadros, incluindo 202/202 em DPR 2. O risco específico do caminho assíncrono do Worker fica fora desse PR. [Largadas verificadas](evidencias/largadas.jsonl) · [Matriz histórica da v2.9](../f91-checkpoint-grades/rtx/checkpoints/resumo-v29.jsonl)

## Roteiro

Em um checkout contendo as referências, prepare o diretório de trabalho e execute a unidade. O perfil original usa Chromium do sistema e Playwright Core do runtime Codex. O corpus vem de `240b787` e a fita de `e7ced43`.

```bash
mkdir -p /tmp/gude-f91c-prova/{a,c,d,refs,scripts,logs}
git archive a174470 | tar -x -C /tmp/gude-f91c-prova/a
git archive fbe8957 | tar -x -C /tmp/gude-f91c-prova/c
git archive b514e0a | tar -x -C /tmp/gude-f91c-prova/d
git archive 240b787 bancada | tar -x -C /tmp/gude-f91c-prova/refs
cp bancada/f91-checkpoint-grades/roteiros/{pagina,pistas}.mjs /tmp/gude-f91c-prova/scripts/
cp bancada/f91-checkpoint-grades/rtx/checkpoints/perfil.mjs /tmp/gude-f91c-prova/scripts/
cp bancada/f91c-divergencia/roteiros/{browser.mjs,chromium.sh,pagina-prefixo.mjs,pagina-sonda.mjs,pagina-leve.mjs,sonda.mjs,rodada.sh} /tmp/gude-f91c-prova/scripts/
node /tmp/gude-f91c-prova/scripts/pistas.mjs > /tmp/gude-f91c-prova/logs/pistas.jsonl
systemd-run --user --unit=gude-f91c-repro --collect \
  --property=StandardOutput=append:/tmp/gude-f91c-prova/logs/repro.jsonl \
  --property=StandardError=append:/tmp/gude-f91c-prova/logs/repro.err \
  /tmp/gude-f91c-prova/scripts/rodada.sh repro node /tmp/gude-f91c-prova/scripts/browser.mjs pixels repro 30
```

Para a série ampliada, use a mesma unidade com nome `gude-f91c-base`, logs próprios e argumentos `base node /tmp/gude-f91c-prova/scripts/browser.mjs pixels base 300` após `rodada.sh`.

Para repetir a sequência original, use uma unidade própria com argumentos `historico taskset -c 28 node /tmp/gude-f91c-prova/scripts/browser.mjs pixels historico 1` após `rodada.sh`.

O argumento adicional `c` após `historico 1` troca a terceira tomada pela base e preserva o prelúdio.

As etapas `historico-sonda` e `historico-leve` repetem o prelúdio e instrumentam só o trio final. Use `rgba-sem-worker` para capturar a variante na base sem Worker. Os brutos são RGBA de 2.560 × 1.440, sem cabeçalho, empacotados em gzip.

Para conferir as largadas, extraia `ff9bc63` na pasta `b` ao lado de `a`, `c` e `d`. Copie `conferir-largada.mjs` para a pasta `scripts` e execute com Node depois de gerar `pistas.json`.
