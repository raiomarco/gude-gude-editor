# F64 · O preparo físico e o Rapier dominam a abertura do Testar simples

A F51 registrou **711 ms** no perfil B com a pista de 200 peças, 200 bolinhas e o Testar simples. Aquele número saiu de três tomadas em `c346370` (605, 711 e 805 ms), com load1 de 36,8 a 36,9. Esta frente instrumentou a base pedida, **`c0dfc97`**, e mediu **330 ms** (303, 330 e 606 ms). Os percentuais abaixo descrevem a nova amostra. A F51 não registrou etapas internas para decompor os seus 711 ms retrospectivamente.

## Perfil B · De Testar até o clique em Largar

Mediana de três tomadas em Chromium com janela, CPU 4×, canvas e rasterização em software, DPR 1. Cada célula tem a mediana em ms e a mediana da participação por tomada. A pista de 200 peças é a mesma montagem sintética da F51. Cima1 e a pista de 200 peças entram pelo botão do editor. A Maratona (Cima4) entra pela mesma função do Testar pela qual a F51 a abriu, pois o editor externo rejeita essa definição quando passa pela validação do campo.

| Etapa no modo simples | Cima1 · 278 ms | Maratona · 2.005 ms | 200 peças · 330 ms |
|---|---:|---:|---:|
| Montagem final, validação e abertura da tela | 16 ms · 5,5% | 400 ms · 22,7% | 19 ms · 6,0% |
| Obter, analisar e avaliar o módulo Rapier | 67 ms · 23,6% | 603 ms · 27,8% | 59 ms · 17,7% |
| Decodificar e inicializar o WASM | 63 ms · 23,0% | 101 ms · 4,8% | 66 ms · 19,0% |
| Preparar grades, formas e medidas da física | 58 ms · 21,5% | 719 ms · 35,8% | 120 ms · 36,3% |
| Criar o mundo e os colisores da pista | 23 ms · 8,3% | 133 ms · 6,5% | 26 ms · 7,8% |
| Posicionar e criar os corpos das bolinhas | 18 ms · 6,8% | 10 ms · 0,6% | 20 ms · 5,9% |
| Desenho com bolinhas antes do clique | 2 ms · 0,7% | 5 ms · 0,3% | 2 ms · 0,8% |
| Espera pelo clique, publicação da simulação e restante | 26 ms · 9,2% | 51 ms · 2,2% | 19 ms · 5,9% |

- **Montagem.** Na pista de 200 peças, `reanalisar` levou 2,5 ms e reaproveitou o objeto montado no editor. A Maratona refaz `montarPista` dentro do Testar (376 ms no simples). Essa entrada também cria seus `Path2D` na abertura (53 ms). Nas outras duas pistas, os caminhos já vêm do desenho do editor.
- **Carga.** A pista começa a ser desenhada em 2D sem bolinhas enquanto o navegador aguarda o Rapier. O primeiro quadro vazio levou 10 / 72 / 9 ms (Cima1 / Maratona / 200 peças). Esse custo já está dentro do intervalo da importação. O primeiro quadro simples com bolinhas levou 2 / 5 / 2 ms. O WOFF2 do Tabler veio antes do clique e `document.fonts.ready` foi aguardado no editor. Depois do clique, só o módulo do Rapier apareceu na linha de recursos. As cinco bolinhas do Testar usam cores e o preparo das texturas 3D é local, por canvas.
- **3D.** O clique em Largar às vezes espera o primeiro quadro, porque o desenho ocupa a thread principal. No perfil B, Cima1, Maratona e 200 peças abriram em 2,57 / 12,26 / 3,81 s em 3D. O primeiro quadro com bolinhas ocupou 2,23 / 10,45 / 3,47 s, incluindo 1,36 / 8,96 / 2,30 s no código dos ladrilhos e 107 / 208 / 118 ms no preparo 3D. Dentro do preparo, as texturas consumiram 31 / 29 / 31 ms. São intervalos da thread do renderizador, sem sincronização forçada de GPU para medir pintura isolada.
- **GC.** As pausas registradas pelo Chrome no período até Largar somaram 7,6 / 76,1 / 11,9 ms no simples (2,8% / 3,8% / 3,6%). O cálculo usa a união de `MinorGC` e `MajorGC` na mesma thread, sem somar eventos V8 aninhados. As pausas já estão dentro das etapas da tabela.

O que acontece em sequência é a validação da montagem, a abertura da tela, a inicialização do módulo, a criação do mundo, os colisores estáticos e as bolinhas na ordem atual e a habilitação de Largar. O desenho do carregamento usa a própria montagem e progride enquanto a carga assíncrona do Rapier aguarda. As grades, formas e medidas do mundo dependem só da foto da pista, com a chave da montagem e a revalidação da faixa da rampa já presentes. Elas podem ser preparadas antes. A semente, as opções do checkpoint, os handles do Rapier e os passos ficam na abertura e na simulação.

## Alvos e protótipos

1. **Preparar a geometria da física no editor.** O [protótipo](preparo.patch) usa a foto completa que o Testar já reaproveita. Espera 200 ms, tenta um intervalo ocioso fora de arrasto e abandona fotos substituídas. Invoca o mesmo preparo derivado com cache fraco por pista. A Maratona, chamada diretamente no Testar, é um controle sem essa antecipação. O custo de um preparo muito grande ainda pode ocupar a thread do editor em uma única tarefa.
2. **Adiantar a obtenção e a análise do módulo Rapier.** O [protótipo](wasm.patch) usa `modulepreload` ao apontar para Testar ou focar o botão. O clique mantém a importação e a inicialização do WASM. A prova com os mesmos quadros carregando pode comparar exatamente seus pixels, mas a cadência real da abertura é um critério separado. No B, o módulo antecipado deu dois quadros de carregamento em vez de três em Cima1 e 200 peças nas cinco rodadas. Isso o elimina.
3. **Antecipar só a geometria 3D independente de câmera.** Isolar ordens e contornos usados para montar ladrilhos e sombras. Manter a criação/cópia dos canvases e a publicação dos ladrilhos na mesma fila do primeiro quadro. O caminho de `desenharLadrilhos` tem cortes aos 4 e 8 ms e depende do zoom, DPR e ordem dos ladrilhos. Adiantar ladrilhos já rasterizados ou mexer nessas cotas pode trocar os primeiros quadros. Alvo para experimento futuro, sem protótipo nesta rodada.

## Cinco pares por caso

Cada rodada alterna duas páginas novas da otimizada `c0dfc97` e duas páginas novas com os protótipos isolados. Antes do clique, a bancada dá 700 ms para o editor e emite o mesmo evento de entrada sobre Testar. Em seguida, aguarda o botão Largar habilitar e o aciona, como na F51. Cada tomada tem 200 bolinhas, modo simples e DPR 1. O preparo é oportunista e estes ganhos pressupõem que houve tempo ocioso antes do clique. A série mede o motor síncrono padrão. Com o Worker opcional, o cache do editor não abastece a cópia no outro processo.

A base é a mediana da média das duas cópias iguais por rodada. O ganho é a mediana das cinco diferenças percentuais contra essa média. O A/A é a maior diferença percentual entre as duas cópias. Um ganho negativo é aumento de tempo.

| Perfil | Pista | Base | A/A | Preparo | Módulo antecipado |
|---|---|---:|---:|---:|---:|
| B · software 4× | Cima1 | 340,4 ms | 23,1% | 334,0 ms · −3,7% | 335,8 ms · +6,9% |
| B · software 4× | Maratona | 1.963,6 ms | 21,0% | 1.901,1 ms · +4,0% | 1.907,4 ms · +2,9% |
| B · software 4× | 200 peças | 374,1 ms | 35,4% | **227,0 ms · +39,3%** | 321,3 ms · +10,8% |
| C · software 6× | Cima1 | 434,1 ms | 24,2% | 452,1 ms · +3,8% | 392,9 ms · +12,9% |
| C · software 6× | Maratona | 2.700,9 ms | 5,7% | 2.933,5 ms · −1,8% | 2.916,6 ms · −0,8% |
| C · software 6× | 200 peças | 530,6 ms | 9,7% | **411,9 ms · +24,2%** | 584,8 ms · −9,2% |
| RTX · Vulkan 1× | Cima1 | 41,5 ms | 35,2% | 31,6 ms · +20,3% | 31,3 ms · +24,6% |
| RTX · Vulkan 1× | Maratona | 226,3 ms | 5,3% | 216,8 ms · +1,5% | 224,0 ms · −0,7% |
| RTX · Vulkan 1× | 200 peças | 54,8 ms | 27,1% | 43,7 ms · +17,4% | 44,9 ms · +11,7% |

Navegador nas CPUs 20–27 e Node na CPU 28 em B e C. RTX nas CPUs 4–11, Node na CPU 2. Chromium 159.0.8154.6 e Node 26.13.1. Canvas e rasterização em software nos dois primeiros perfis e habilitados com ANGLE Vulkan na RTX 4090 Laptop. O protótipo de preparo ganhou em quatro rodadas no B e cinco no C na pista de 200 peças. O número de quadros de carregamento visto antes do clique em Largar foi três nas duas cópias da base e no preparo em todas as rodadas de software. Na RTX, as próprias cópias iguais oscilaram entre um e dois quadros nessa pista. O preparo ficou nesse intervalo e o módulo antecipado chegou a zero.

O preparo medido ficou como candidato local em `fix/otimizado-abrir` (`43b00b2`). O patch da branch é byte a byte o mesmo dos arquivos dos ensaios. Ele depende de duas peças que `0741412` ainda não tem, o cache de `prepararPista` e a reutilização da foto montada do editor. O patch isolado falha em `git apply --check` sobre `0741412`, em `editor.js` e `fisica.js`. Um porte autocontido teria de trazer parte dos PRs de preparo e de reutilização da montagem, e cruzaria as mudanças de grade fina/preparo na criação do mundo. A antecipação do módulo poderia ser portada em uma mudança pequena, mas falhou no carregamento. Não há rascunho independente que valha abrir nesta base.

## Física

`bancada/conferir.mjs` bateu em 3/3 cenários por lado (base e os dois protótipos), com a semente 123456789, 200 bolinhas, 3.600 passos e checkpoints a cada 60 passos. As assinaturas de Cima1, Maratona e Diagonal de 200 peças foram `8560450a`, `f2a77bc2` e `bf54f5b3`. A Diagonal é a amostra de 200 peças do conferidor. O ensaio de abertura no navegador usa a outra montagem de 200 peças, a da F51.

## Prova dos primeiros quadros

A janela X11 usa viewport de 1.280 × 720 e DPR 1 ou 2. O roteiro compara os quatro canais, sem tolerância, da janela inteira e do canvas antes da composição. Cada teste registra a primeira tela, três quadros de carregamento, três quadros prontos e três após Largar. São três pistas, dois modos, dois DPRs e dois custos internos (2 e 9 ms para o ramo dos ladrilhos). A mesma barreira na inicialização do WASM alinha o momento da transição para as bolinhas. O relógio lógico dos quadros é de 60 Hz fixo, e o navegador tem duas atualizações nativas para compor cada quadro lógico antes da captura. A barreira serve à comparação de imagem. Os pares registram à parte a quantidade natural de quadros que a pessoa vê durante o carregamento.

O ensaio também lê o estado e a assinatura aos 360 passos, com amostras de estado a cada 30 passos, na montagem que acabou de abrir pelo Testar. Em software, todos os lados deram as mesmas assinaturas por pista, `62819237` (Cima1), `9fd5c7b2` (Maratona) e `9a30f086` (montagem da F51). Uma captura exploratória sem esperar a composição encontrou, até na v2.7 contra ela mesma, pequenas diferenças de um nível por canal em poucos pixels da barra. A prova usa o compositor no seu perfil normal e aguarda a composição, sem excluir a barra do critério.

A sonda do cache confirmou que o preparo já existia antes do clique em Cima1 e 200 peças nos dois backends. A base passou a ter cache só depois de abrir. Na Maratona, que entra diretamente no Testar, ambos passaram a ter cache só depois de abrir.

Na coleta principal com Chromium 159, os totais abaixo são quadros divergentes entre a v2.7 e cada lado, na janela inteira e no canvas. As duas superfícies deram as mesmas contagens.

| Backend e pista | v2.7 A/A | Otimizada | Preparo | Módulo antecipado |
|---|---:|---:|---:|---:|
| Software · três pistas | 0/240 | 0/240 | 0/240 | 0/240 |
| RTX · Cima1 | 0/80 | 0/80 | 0/80 | 0/80 |
| RTX · 200 peças | 0/80 | 0/80 | 0/80 | 0/80 |
| RTX · Maratona | **4/80** | 5/80 | 3/80 | 3/80 |

Na coleta principal da Maratona, as diferenças apareceram só no primeiro quadro de carregamento, inclusive na v2.7 contra ela mesma. Sem leitura direta do canvas, o A/A ainda divergiu em 5/80. Os resíduos do primeiro quadro ficaram em contornos da pista, com até 1.496 pixels diferentes em uma comparação A/A. Houve também seis diferenças da base otimizada em quadros com bolinhas no 3D, DPR 2 e custo de 9 ms nessa rechecagem. Estado, texto de carregamento, semente e assinatura física coincidiram. No Chromium 157, outra rechecagem sem leitura direta manteve a divergência no A/A (3/80). Uma fita de diagnóstico no DPR 2 registrou a mesma sequência e os mesmos argumentos, caminhos e estilos em 2.054 chamadas do Canvas 2D no primeiro quadro. O SHA-256 da fita foi `8407039fa14d2cb7a7dc11b3d96228898582b38dbf502b2860c6c3164f4003bc` nos cinco lados, e ainda assim duas cópias da v2.7 produziram RGBA diferente. O controle da v2.7 na Maratona não estabeleceu uma referência RGBA estável na RTX. A paridade integral desse caso fica em aberto.

Os hashes por quadro, as assinaturas, as 180 tomadas de desempenho, os rastros resumidos das etapas, a sonda do cache e o diagnóstico por contorno estão nas [evidências](evidencias.tar.gz).

## Reprodução

Com o navegador e Playwright Core já disponíveis no surge. Cada unidade pesada registra a própria linha antes de rodar e limpa no `EXIT`. O lançador verifica o load1 e usa escopo de 4 GiB para Chromium. Rode as unidades uma por vez.

```bash
temp_f64=$(mktemp -d /tmp/gude-f64.XXXXXXXX)
roteiro_f64="$PWD/bancada/abrir-testar"
mkdir -p "$temp_f64"/{v27,base,preparo,wasm}
git archive 0741412 | tar -x -C "$temp_f64/v27"
for lado_f64 in base preparo wasm; do
  git archive c0dfc97 | tar -x -C "$temp_f64/$lado_f64"
done
git -C "$temp_f64/preparo" apply "$roteiro_f64/preparo.patch"
git -C "$temp_f64/wasm" apply "$roteiro_f64/wasm.patch"

acao_f64=perfil
perfil_f64=b
systemd-run --user --unit="gude-f64-$acao_f64-$perfil_f64" --collect --wait \
  --property="StandardOutput=append:$temp_f64/$acao_f64-$perfil_f64.jsonl" \
  "$roteiro_f64/executar.sh" "$acao_f64" "$perfil_f64" "$temp_f64" base

for perfil_f64 in b c rtx; do
  systemd-run --user --unit="gude-f64-pares-$perfil_f64" --collect --wait \
    --property="StandardOutput=append:$temp_f64/pares-$perfil_f64.jsonl" \
    "$roteiro_f64/executar.sh" pares "$perfil_f64" "$temp_f64" base aa preparo wasm
done

systemd-run --user --unit=gude-f64-fisica --collect --wait \
  --property="StandardOutput=append:$temp_f64/fisica.log" "$roteiro_f64/fisica.sh" "$temp_f64"

for perfil_f64 in b rtx; do
  systemd-run --user --unit="gude-f64-rgba-$perfil_f64" --collect --wait \
    --property="StandardOutput=append:$temp_f64/rgba-$perfil_f64.jsonl" \
    "$roteiro_f64/executar.sh" rgba "$perfil_f64" "$temp_f64" v27 v27aa base preparo wasm
done

# Rechecagem da Maratona sem leitura direta do canvas.
# Acrescente --setenv=F64_PISTAS=cima4 --setenv=F64_SO_TELA=1 à unidade RGBA.
# F64_CHROMIUM=/usr/bin/chromium seleciona o Chromium 157 instalado no surge.
# F64_FITA=1 registra as chamadas do primeiro quadro. Use F64_MODOS=simples,
# F64_DPRS=2 e F64_CUSTOS=2 para reproduzir a sonda registrada.

python3 -I "$roteiro_f64/resumir.py" perfil "$temp_f64/perfil-b.jsonl"
python3 -I "$roteiro_f64/resumir.py" pares "$temp_f64"/pares-{b,c,rtx}.jsonl
python3 -I "$roteiro_f64/resumir.py" rgba "$temp_f64"/rgba-{b,rtx}.jsonl
```
