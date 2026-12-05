# F47 · Worker do Testar na RTX

A matriz com 200 ms reais entre quadros passou: **2.112/2.112 quadros RGBA idênticos**, com A/A e física iguais. A prova cobre essa cadência e os roteiros abaixo; **não demonstra identidade em todas as cadências**. Sem essa pausa, dois quadros divergiram, e uma sonda mostrou que a própria v2.7 também muda de imagem quando a cadência real muda, apesar do relógio injetado. Ainda não é possível atribuir essas diferenças ao Worker nem descartá-las em uso real.

## Método

Controle: v2.7 `0741412`. Candidata: `ff40219`, em `fix/pr-worker-testar-identico`. Chromium 159.0.8154.6, RTX 4090 Laptop, driver NVIDIA 620.70.6, ANGLE Vulkan 1.4.357, Xvfb com janela, Canvas 2D e rasterização acelerados. A bancada confere esses atributos por CDP e o limite de 4 GiB do escopo systemd. Chromium usa CPUs 4–11 e Node a CPU 2.

A matriz da F46 cobre Cima1 e Maratona (`cima4`), 200 e 1.000 bolinhas, modos simples e 3D, com e sem queda, DPR 1 e 2. Cada uma das 32 células tem 66 quadros, incluindo zoom, pausa, câmera lenta, Largar, Recomeçar e Voltar. A queda é induzida pela bancada. O relógio dos RAFs e `performance.now()` é injetado; no perfil ritmado há também uma pausa real de 200 ms após cada quadro. A cópia para leitura é feita em CPU, 1:1, sem ler repetidamente o contexto acelerado. A comparação inclui SHA-256 do RGBA, assinatura física, pose, passo, fração, placar e eventos.

## Resultados

O A/A completo precedeu cada matriz A/B. Em cada célula A/B há ainda duas tomadas da v2.7 como controle. A tabela agrupa oito células por pista e DPR, incluindo todos os modos, quantidades e quedas; os valores são quadros idênticos/comparados.

| Pista | DPR | A/A ritmado | Worker ritmado | Worker sem pausa real |
|---|---:|---:|---:|---:|
| Cima1 | 1 | 528/528 | 528/528 | 528/528 |
| Cima1 | 2 | 528/528 | 528/528 | 528/528 |
| Maratona | 1 | 528/528 | 528/528 | 528/528 |
| Maratona | 2 | 528/528 | 528/528 | 526/528 |
| **Total** | | **2.112/2.112** | **2.112/2.112** | **2.110/2.112** |

O A/A sem pausa também deu 2.112/2.112. A conferência física independente passou em **43/43 casos**, incluindo 16 com queda, e `fisica.js`, `blocos.js` e Rapier da candidata coincidem byte a byte com a v2.7. Os 16 casos da matriz com queda confirmaram o corte e o recuo do Worker.

Evidências: [A/A sem pausa](evidencias/aa.jsonl), [A/B sem pausa](evidencias/pixels.jsonl), [A/A ritmado](evidencias/aa-ritmado.jsonl), [A/B ritmado](evidencias/ab-ritmado.jsonl) e [física](evidencias/fisica.txt). O resultado anterior da F46, 4.520/4.520 em software, é histórico e não foi repetido nesta frente, pois não houve correção de código.

## Diferença e limite do controle

Sem pausa, os dois casos divergentes são Maratona, 1.000 bolinhas, 3D e DPR 2, com e sem queda. Ambos diferem em um mesmo quadro logo após o zoom, antes do corte. A repetição sem queda encontrou 23 pixels diferentes, com variação máxima de um nível por canal; física, pose, câmera e atributos visuais das bolinhas eram iguais. A candidata no caminho síncrono passou nessa célula.

O A/A com cadências reais distintas reproduziu uma diferença na **própria v2.7**: uma tomada imediata e outra com 200 ms por quadro diferiram em 1/66, mesmo com o relógio injetado. No perfil ritmado, v2.7 e Worker deram a mesma imagem nessa célula, mas o hash da v2.7 mudou em relação ao perfil sem pausa. Nessa sonda as esperas do Worker caíram de 66 para 7. Veja [A/A com cadências distintas](evidencias/aa-cadencia.jsonl) e [sonda ritmada](evidencias/intervalo.jsonl).

Na sonda do quadro divergente, os argumentos e transformações de `drawImage` e os hashes em CPU das 26 superfícies usadas foram iguais; os 12 ladrilhos observados no instante do uso também foram iguais. Os hashes estão em [fontes-prova.jsonl](evidencias/fontes-prova.jsonl). O quadro parcial após a sombra da plataforma era igual. Uma leitura depois da composição dos ladrilhos mudou o próprio controle e tornou as tomadas iguais entre si: ela interfere na prova e não é uma correção. A origem exata da sensibilidade à cadência na composição GPU continua não comprovada.

**Nenhuma correção foi aplicada.** A prova sem pausa continua com duas diferenças; igualar a cadência demonstrou um perfil adicional, não uma garantia geral. A próxima investigação precisa controlar a cadência real ou o estado de composição sem alterar a imagem da referência, e testar também a sequência sem espera do Worker e uma com resposta pendente.

O primeiro lançamento do A/B após o A/A não abriu o Xvfb; foi encerrado e a matriz retomada em unidade separada. As tomadas concluídas foram preservadas. Não houve contato com o repositório do Felps nem push.

## Reprodução

Com os objetos Git locais e o Chromium indicado por `F46_CHROMIUM`, rode cada etapa numa unidade systemd e espere o término antes da seguinte. `executar.sh` registra e remove sua carga sob o lock comum; ele também recusa iniciar a GPU enquanto houver `gude-f45` na fila. Use diretórios de saída diferentes para preservar as evidências.

```bash
systemd-run --user --unit=gude-f47-aa --collect --setenv=F47_INTERVALO_REAL=200 \
  -p StandardOutput=append:/tmp/gude-f47-aa.jsonl \
  "$PWD/bancada/worker-rtx/executar.sh" /tmp/gude-f47-trabalho aa
# Depois de conferir que o A/A terminou com sucesso:
systemd-run --user --unit=gude-f47-ab --collect --setenv=F47_INTERVALO_REAL=200 \
  -p StandardOutput=append:/tmp/gude-f47-ab.jsonl \
  "$PWD/bancada/worker-rtx/executar.sh" /tmp/gude-f47-trabalho pixel
```

O filtro opcional de pixel é `pista/bolinhas/modo/queda/DPR`. Sem `F47_INTERVALO_REAL`, as tomadas não recebem a pausa real. O modo `fisica` executa o conferidor independente. As opções de diagnóstico `F47_DEBUG`, `F47_ETAPAS`, `F47_AAA`, `F47_SO_CANDIDATO` e outras sondas no código modificam a observação e não substituem a matriz principal.
