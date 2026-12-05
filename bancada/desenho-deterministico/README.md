# F40 · Desenho 3D com estados gravados

A bancada mede os mesmos quadros de desenho da base e das candidatas. A física, o preparo do desenhador e a captura dos estados ficam fora do tempo de desenho.

## Medição

- **Carga.** Maratona, 1.000 bolinhas, semente `123456789` e posições iniciais espalhadas como na F38. A bancada executa a física a 60 Hz uma vez por série e guarda um estado a cada dois passos. São 24 quadros, com 2 cortes nos passos 12 e 36, 24 quadros com blocos tremendo e 15 com fade em andamento. A câmera passa pelo enquadramento inteiro, zoom e arrasto subpixel em direção ao primeiro corte.
- **Relógios.** Cada chamada recebe o mesmo tempo sintético, inclusive nas consultas internas a `performance.now()` que controlam a fila de ladrilhos. A referência original de `performance.now` mede o tempo de parede da chamada e da sincronização. O replay roda em laço síncrono e não usa rAF. A gravação preserva a identidade das bolinhas no replay, as velocidades consultadas durante voos e a grade do piso após cada corte.
- **Canvas.** Viewport de 1280×720, DPR 1 e alpha padrão. Depois de cada quadro, um canvas 1×1 em software copia e lê o pixel central para forçar a sincronização do desenho necessário para aquela leitura. O Canvas principal mantém a política normal de aceleração. O tempo de parede inclui essa espera, cuja parcela aparece também em `flushMs`. Isso mede um desenho com leitura síncrona, sem abranger a composição e apresentação de um quadro pelo navegador.
- **CPU.** `TaskDuration` do CDP com `timeDomain: threadTicks` é o tempo de CPU das tarefas da thread principal do renderizador durante o lote. Inclui restauração dos estados e sobrecarga do laço. Trabalho em outras threads, inclusive rasterização e compositor, fica fora desse contador.
- **Ambiente.** Surge, Chromium 159.0.8154.6, Node 26.13.1, CPUs 4–11 para o Chromium e CPU 2 para o Node. CDP 4× nos dois perfis, com RTX 4090 Laptop via ANGLE/Vulkan no A e Canvas 2D e rasterização em CPU com SwiftShader no B. `SystemInfo.getInfo` confirma esses estados em janela Xvfb e em headless. Cada navegador roda sob escopo systemd com `MemoryMax=4G`.
- **Pareamento.** Um replay completo aquece cada módulo. Cada rodada abre e fecha com a base, intercala o controle A/A e gira e inverte a ordem dos protótipos. Cada tomada começa com um desenhador novo do mesmo módulo aquecido. A referência de cada posição é a interpolação entre as duas tomadas da base na rodada. O ganho é a redução mediana de tempo. A regra de decisão pede ganho acima do maior desvio absoluto do A/A e vantagem em pelo menos quatro dos cinco pares. As tomadas em janela representam o uso do editor com janela. O headless serve de comparação.
- **Variantes.** Descarte de cópias inteiras fora do clip de tremor, snapshot da sombra entre cortes, máscara da rampa por ladrilho e as três mudanças juntas. Os patches da F38 são montados sobre cada base. Na combinação, a rotina de liberação inclui as duas mudanças dos patches da sombra e da máscara.

## Reproduzir

A partir da raiz do fork, com os objetos Git locais `0741412`, `96ccda2` e `4a8b7bd`. A bancada carrega arquivos locais pelo loopback. `F34_CHROMIUM` e `PLAYWRIGHT_CORE` permitem indicar os binários usados.

Para medir qualquer patch aplicável a um commit local, passe o commit (ou `v27` ou `opt`), o modo e o perfil. Cada patch informado vira uma candidata independente. Sem arquivos, `v27` e `opt` executam os quatro protótipos da F38.

```bash
systemd-run --user --unit=gude-f40-meu-patch --collect --wait \
  --property=WorkingDirectory="$PWD" \
  /usr/bin/bash -c 'F40_TEMP=/tmp/gude-f40-meu-patch \
    bancada/desenho-deterministico/executar.sh 0741412 janela b /caminho/patch.diff \
    > "$PWD/meu-patch.jsonl"'
python3 bancada/desenho-deterministico/resumir.py meu-patch.jsonl
rm -rf /tmp/gude-f40-meu-patch
```

Use `janela` ou `headless`, perfil `a` ou `b`, e um diretório temporário novo por execução. `F40_PARES` muda o número de rodadas. `F40_PISTA`, `F40_BOLINHAS` e `F40_QUADROS` mudam a carga. `F40_FLUSH=nenhum` desliga a leitura para uma sondagem do custo síncrono. `F40_REFAZER=1` força quatro reconstruções de ladrilhos para sondar o cache de máscara. O resumo aceita `--metrica cpuMs`, `emitirMs` e `flushMs`, além de JSONL comprimido.

`F40_SO_AA=1` roda só os controles. `F40_CPU_RENDERIZADOR=6` fixa a thread principal do renderizador na CPU 6 dentro do conjunto 4–11. `F40_PAREAMENTO=quadro` aceita até um patch e alterna os desenhadores a cada quadro, usando uma superfície por instância e a média das duas instâncias da base como referência. O contador de CPU do CDP cobre o lote inteiro nessa modalidade e fica fora da comparação por variante.
