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
cp bancada/f91c-divergencia/roteiros/{browser.mjs,chromium.sh,pagina-prefixo.mjs,pagina-sonda.mjs,sonda.mjs,rodada.sh} /tmp/gude-f91c-prova/scripts/
node /tmp/gude-f91c-prova/scripts/pistas.mjs > /tmp/gude-f91c-prova/logs/pistas.jsonl
systemd-run --user --unit=gude-f91c-repro --collect \
  --property=StandardOutput=append:/tmp/gude-f91c-prova/logs/repro.jsonl \
  --property=StandardError=append:/tmp/gude-f91c-prova/logs/repro.err \
  /tmp/gude-f91c-prova/scripts/rodada.sh repro node /tmp/gude-f91c-prova/scripts/browser.mjs pixels repro 30
```

Para a série ampliada, use a mesma unidade com nome `gude-f91c-base`, logs próprios e argumentos `base node /tmp/gude-f91c-prova/scripts/browser.mjs pixels base 300` após `rodada.sh`.

Para repetir a sequência original, use uma unidade própria com argumentos `historico taskset -c 28 node /tmp/gude-f91c-prova/scripts/browser.mjs pixels historico 1` após `rodada.sh`.

O argumento adicional `c` após `historico 1` troca a terceira tomada pela base e preserva o prelúdio.
