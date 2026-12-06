# F65c · Dois pixels da rampa explicam os seis quadros divergentes

Em 06/12/2026, no surge, a sonda reproduziu todos os hashes divergentes da F65b em 3D, DPR 2, RTX e custo interno de 9 ms. Em tomadas intercaladas, houve divergência posterior em 1/4 de `c0dfc97`, em 2/6 de `43b00b2` e em 0/5 da v2.7. A abertura da Maratona pelo catálogo chama `aoTestar` diretamente e monta a pista naquele momento. O preparo ocioso de `43b00b2` atua sobre a montagem reutilizada pelo botão **Testar** do editor.

`b953bc6` restaura o desenho da rampa da v2.7, com caminho corrente do Canvas para traços, recortes e máscara de chão e a composição original das camadas. O piso da plataforma continua usando o `Path2D` em cache. A cota dos ladrilhos e o preparo da física seguem os fluxos verificados em `43b00b2`.

## Onde o RGBA muda

Cada comparação abaixo usa uma tomada com os mesmos hashes divergentes da F65b e uma tomada da v2.7 com os hashes de referência daquela frente. Coordenadas são inclusivas, em pixels físicos, desde o canto superior esquerdo. A janela e o canvas têm a mesma diferença.

| Quadro | Pixels | Grupo de 23 pixels | Grupo de 18 pixels | Maior delta de canal |
|---|---:|---|---|---:|
| `pronto-1` | 41 | `(1253,1052)` a `(1259,1057)` | `(1120,1373)` a `(1125,1377)` | 2 |
| `pronto-2` | 41 | `(1253,1052)` a `(1259,1057)` | `(1120,1373)` a `(1125,1377)` | 2 |
| `pronto-3` | 41 | `(1253,1052)` a `(1259,1057)` | `(1120,1373)` a `(1125,1377)` | 2 |
| `largou-1` | 41 | `(1253,1052)` a `(1259,1057)` | `(1120,1373)` a `(1125,1377)` | 2 |
| `largou-2` | 41 | `(1253,1052)` a `(1259,1057)` | `(1120,1373)` a `(1125,1377)` | 2 |
| `largou-3` | 41 | `(1253,1052)` a `(1259,1057)` | `(1120,1373)` a `(1125,1377)` | 2 |

O ladrilho `-7|-1|0` tem dois pixels de origem com RGB diferente. `(474,283)` muda de `[74,97,133,255]` para `[75,98,135,255]`, perto da emenda das paredes dos blocos 249 e 250. `(432,384)` muda de `[107,126,157,253]` para `[106,125,155,253]`, perto da borda do bloco 328. Os ladrilhos `-7|-1|-1`, `-7|0|-1` e `-7|0|0` são idênticos.

Nos dois lados, o nível pedido é `-5`. Os 9 ms excedem o limite de 8 ms e deixam a cota em zero, com o zoom parado. `pronto-1` cria os mesmos quatro ladrilhos auxiliares de nível `-7`. A ordem de cópia é idêntica por quadro e os seis quadros reutilizam os quatro ladrilhos. A ampliação do nível `-7` até a tela espalha os dois pixels do ladrilho.

A v2.7 desenha a rampa com o caminho corrente do contexto. A base otimizada reutiliza `Path2D` na máscara, nos traços e nos recortes. O Chromium na RTX variou o raster final do ladrilho com essa implementação. Restaurar toda a rampa coincidiu nas seis tomadas exploratórias de DPR 2. Restaurar só a máscara (`f6c337d`) coincidiu nas três tomadas desse caso na matriz RTX, mas em DPR 1 e 9 ms houve seis divergências em duas das três tomadas. A sonda isolada e instrumentada de DPR 1 repetiu a referência até com o código anterior, portanto não isolou uma operação do Canvas responsável por aquele caso. Restaurar só os topos dos postes, as superfícies auxiliares compartilhadas ou a sequência de `save` e `restore` ainda permitiu o hash divergente em DPR 2. A decisão interna de rasterização do Chromium não foi instrumentada.

## Leituras de tempo

| Caminho | Leituras | Cobertura na prova F65b/F65c |
|---|---|---|
| Montagem (`blocos.js:969`) | Início e fim de `abrirEncontros` via `performance.now()`. O tempo alimenta o atalho de 8 ms no **arrasto** em `editor.js:2401`. | Relógio lógico durante a montagem do Testar, com delta zero. Os 2/9 ms desta prova são dos ladrilhos. A montagem completa chamada pelo catálogo pede encontros. A F63 tem sua própria injeção no arrasto. |
| Abertura e quadro (`externo.js:304`, `:484`, `:540`, `:544`, `:546`, `:561`, `:569`, `:572`) | `performance.now()` ao guardar `teste.ultimo`. Timestamp de RAF para `dt`, fase visual e animações. Início, verificação de 25 ms e fim do lote de física, na principal ou no Worker. | RAF da aplicação a 60 Hz e `performance.now()` no mesmo instante lógico. A prova direta roda na principal. O custo da física fica em zero na comparação visual. |
| Desenho 3D (`desenho.js:784`, `:1912`, `:1993`) | `performance.now()` no início de `desenharQuadro`. Uma leitura em `desenharLadrilhos` serve ao zoom e ao limite de 8 ms. Outra verifica o orçamento de 4 ms para refazer um ladrilho velho. | Início no instante lógico. As duas leituras de `desenharLadrilhos` recebem os mesmos 2/9 ms em ambos os lados. A segunda pode ficar fora da execução por curto-circuito. |
| Turbo do 3D (`desenho.js:2130`) | Uma leitura de `performance.now()` em `turboNoChao` quando o degrau de zoom de uma entrada em cache muda. | Usa o relógio lógico, sem adicional de 2/9 ms. A câmera da abertura fica fixa, portanto esse ramo não entra. A fase visual recebe o timestamp do quadro. |
| Editor adjacente à abertura (`editor.js:833`, `:2280`, `:2334`, `:3071`) | RAF de `quadro`, com fallback `performance.now()`, para pan, zoom, cadência e animação. `performance.now()` ao marcar zoom e os dois caminhos de alerta de choque durante edição. | A captura da Maratona não abre o editor. O editor fica oculto antes do primeiro desenho do Testar. Leituras feitas antes da instalação do relógio são nativas. |
| Preparo ocioso e compositor | `setTimeout` de 200 ms e `IdleDeadline.timeRemaining()` em `editor.js:664` e `:668`. Dois RAFs nativos para compor a captura. | O ocioso está fora do caminho do catálogo. Os RAFs nativos aguardam a composição e seus timestamps não entram no desenho. A bancada fecha o aviso do 3D antes da abertura e libera a barreira do WASM depois de `carregando-3`. |

A busca nos módulos da aplicação encontrou zero leituras de `Date.now()` nesse caminho. O relógio interno da GPU segue o navegador. A trilha confirma que ele não altera as decisões da cota e do zoom no caso divergente. A exceção de `carregando-1` continua sendo aplicada exclusivamente à família de imagens observada no A/A da v2.7.

## A matriz fechou em 16 de 16 casos

Chromium 159.0.8154.6, Xvfb, viewport de 1.280 × 720, 200 bolinhas e semente `123456789`. O CDP confirmou Canvas e rasterização habilitados na RTX 4090 Laptop via ANGLE/Vulkan e em software com SwiftShader.

| Perfil | Casos | Referências v2.7 aceitas | RGBA estrito da candidata | Variante de `carregando-1` |
|---|---:|---:|---:|---:|
| RTX | 8/8 | 49 | 216/216 | 24/24 |
| Software | 8/8 | 40 | 216/216 | 24/24 |

Estado e física coincidiram nas 48 tomadas aceitas da candidata. Em todos os perfis, a assinatura de 360 passos foi `9fd5c7b2` e o SHA-256 dos estados a cada 30 passos foi `7c78c928135a47db2fc0dd1886875885d13b846c96486dc984102ae79bdc81aa`.

No complemento sem sincronização, a própria v2.7 divergiu depois do carregamento em 3D a 2 ms, em seis quadros no DPR 1 e quatro no DPR 2. A bancada repetiu os dois casos com uma leitura de 1 px de cada ladrilho logo após sua criação e antes da primeira cópia. A intervenção fica no roteiro de captura. Em cada DPR, as sete referências repetiram todos os quadros posteriores e as três candidatas coincidiram. A validação exige também o RGBA exato da série principal para todos os quadros, com a exceção já prevista de `carregando-1`. Os 14 casos restantes usam a captura original, incluindo os dois casos 3D a 9 ms na RTX.

A intervenção anterior da F65 fazia leituras em outro ponto da composição e alterava o RGBA posterior. A leitura por ladrilho foi aceita pela igualdade com a rodada principal fora do primeiro quadro de carregamento, além do A/A repetido. O complemento original instável fica registrado para dar visibilidade à divergência da referência.

[Resumo validado](evidencias-3/resumo.jsonl), [matriz RTX](evidencias-3/matriz-rtx.jsonl.gz), [matriz software](evidencias-3/matriz-software.jsonl.gz), [complemento RTX simples](evidencias-3/extra-simples.jsonl.gz), [complemento instável RTX 3D](evidencias-3/extra-3d-original.jsonl.gz) e [repetição sincronizada](evidencias-3/sync-ladrilho.jsonl.gz).

## A página passou no roteiro da F63

`otimizado-2.7-abrir` aponta para `b953bc6`. `pages-2.7-abrir` aponta para `59620a4`, a partir de `dc1c937`. Os três módulos atualizados na cópia otimizada da página correspondem byte a byte à candidata. O lado original e os ganchos da comparação são os mesmos de `dc1c937`.

| Perfil | Testar com poses e RGBA iguais | Editor com estado e RGBA iguais |
|---|---:|---:|
| RTX | 256/256 | 1.784/1.784 |
| Software | 256/256 | 1.784/1.784 |

Em cada combinação de perfil, DPR e Worker, o Testar passou em 64/64 quadros da Maratona com 1.000 bolinhas, em simples e 3D, com e sem queda. O editor passou em 446/446 quadros de arrasto, zoom e geração, somando 223 quadros por custo de 2 e 9 ms. A prova de página usa o roteiro da F63 com seus próprios relógios e o limite verificado de 4 GiB. [Resumo da página](evidencias-3/pagina-resumo.jsonl) e [registros brutos](evidencias-3/pagina.tar.gz).

O conferidor em Node repetiu 3/3 cenários da F64 em 3.600 passos com 200 bolinhas. As assinaturas foram `8560450a` em Cima1, `f2a77bc2` na Maratona e `bf54f5b3` na Diagonal de 200 peças. [Conferência da física](evidencias-3/fisica.log).

A sonda pelo botão **Testar** encontrou a geometria já preparada antes do clique em Cima1 e na montagem de 200 peças. Em `c0dfc97`, ela ficou disponível depois da abertura nos dois casos. [Sonda do preparo](evidencias-3/cache.jsonl).

As duas branches locais passam pelo critério de publicação desta frente. O custo da rampa restaurada sob relógio real ficou sem medição nesta frente. Os commits ficaram no repositório local.

## Evidências do diagnóstico

[Região e pixels de origem](evidencias-3/regiao.jsonl), [trilha por quadro e por ladrilho](evidencias-3/trilha.jsonl.gz), [isolamento das camadas](evidencias-3/camadas.jsonl.gz), [variantes da rampa](evidencias-3/rampa.jsonl.gz), [sonda isolada de DPR 1](evidencias-3/sonda-dpr1.jsonl.gz) e [matriz RTX da tentativa que mudou só a máscara](evidencias-3/mascara-rtx.jsonl.gz).

## Reprodução

Extraia `0741412` e a candidata em `v27/` e `candidata/` dentro de um diretório temporário próprio. Com Chromium 159 e Playwright Core instalados, rode uma unidade por vez. O lançador recusa load1 acima de 60 ou outra carga GUDE registrada e usa o escopo de 4 GiB. Na RTX, o navegador usa CPUs 4–11. Em software, usa 20–27. Node fica na CPU 2.

```bash
roteiro="$PWD/bancada/abrir-rtx"
for perfil in rtx software; do
  modos=simples,3d
  if [[ $perfil == rtx ]]; then modos=3d,simples; fi
  systemd-run --user --wait --collect --unit="gude-f65c-matriz-$perfil" \
    --setenv=F64_PISTAS=cima4 --setenv="F64_MODOS=$modos" \
    --property="StandardOutput=append:$temp_f65c/$perfil.jsonl" \
    "$roteiro/executar.sh" rgba "$perfil" "$temp_f65c" \
    v27 v27 v27 v27 v27 candidata candidata candidata
done
```

Para complementar a família do primeiro quadro, mantenha o mesmo perfil e filtre com `F64_MODOS`, `F64_DPRS` e `F64_CUSTOS`, passando apenas `v27` para aumentar a amostra. Passe os JSONL da matriz e dos complementos a `analisar-3.py`. A conferência valida os 16 casos, os dez quadros de cada tomada, o estado e os checkpoints da física. Na sonda, `F65C_TRACE=1` registra cota, criação e cópia. `F64_PNG=1` salva imagens da janela e do canvas. `F65C_PNG_LADRILHOS=1` exporta os ladrilhos depois dos quadros, sem leitura intermediária.

Para repetir o A/A que estabilizou, use `F64_MODOS=3d`, `F64_CUSTOS=2` e `F65C_SYNC_LADRILHO=1` na RTX com sete `v27` e três `candidata`, mantendo os dois DPRs. Passe essa coleta a `analisar-3.py --estabilizado`, junto da matriz original e do complemento simples. O analisador confere se a sincronização preservou a referência da rodada principal antes de usar a repetição.

O lançador abaixo repete o roteiro da F63 (`f78a16f`) com a revisão local `59620a4`.

```bash
for perfil in rtx software; do
  for etapa in testar editor; do
    systemd-run --user --wait --collect --unit="gude-f65c-pagina-$perfil-$etapa" \
      "$roteiro/pagina-3.sh" "$perfil" "$etapa" "$temp_f65c/pagina-$perfil-$etapa" 59620a4
  done
done
```
