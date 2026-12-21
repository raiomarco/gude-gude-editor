# F135 • Lados das paredes no editor

A candidata é `be3da210662103012b4b2468ed08867c6ea406ce`, sobre `origin/pr/reuso-editor` em `389067ee`. A referência publicada é `d0b95eca`. A raiz desta bancada contém uma versão mais antiga do jogo. Os ensaios extraem as árvores do Git para diretórios próprios e carregam os módulos dessas árvores.

## Como reproduzir

Use a raiz de uma cópia limpa de `aud/f135`, Node 26.15, Chromium 159, Playwright Core 1.66.1 e o Xvfb do surge. A unidade de navegador usa 4 GiB por escopo. Espere cada unidade terminar antes de iniciar a próxima. O registrador usa as travas do arquivo e de seu .lock e remove a própria linha no EXIT. Cada tomada de navegador verifica também o load1.

```bash
set -eu
npm install --no-save --no-package-lock playwright-core@1.66.1
f=bancada/f135
bash "$f/mescla.sh" v297/lados-adiados arvores > mescla.log
bash "$f/direta.sh" > direta.log
rodar_f135() {
  local nome=$1
  shift
  systemd-run --user --wait --collect --unit="gude-f135-$nome" --working-directory="$PWD" \
    -p StandardOutput="file:$PWD/$nome.log" -p StandardError="file:$PWD/$nome.err" \
    bash bancada/f135/carga.sh "$nome" "$@"
}
rodar_f135 fisica bash "$f/fisica.sh" "$PWD/arvores/B"
rodar_f135 lados node "$f/lados.mjs" arvores
rodar_f135 imagens "$f/rodar.sh" imagem arvores software
rodar_f135 rtx "$f/rodar.sh" imagem arvores rtx
rodar_f135 ganho "$f/rodar.sh" ganho arvores software
rodar_f135 corrida "$f/rodar.sh" corrida arvores software 1 tudo-caro
node "$f/resumo.mjs" imagens.log rtx.log ganho.log corrida.log
```

## Consumidores

- Em blocos.js, montarPista mantém o padrão imediato. Na edição, o WeakMap guarda o chão por identidade da pista já montada. garantirLados usa as paredes após os encontros, na ordem original, e apaga a entrada depois do cálculo. O vetor pronto mantém identidade. O chão não entra na serialização.
- Em codigo.js, lerPista para corrida mantém os lados. A abertura externa pede paraEditar e entrega a análise a abrirDefinicao. codificar confere o campo e cascasDosBlocos lê geometria para a ordem do formato 9. Nenhum desses dois usos locais da montagem inicia simulação.
- Em editor.js, reanalisar cobre abertura, giro, colagem, histórico, exclusão, tema e fim de arrasto. A montagem rápida do arrasto e as tentativas de desconexão só alimentam desenho, ligações e cruzamentos. Os cartões fazem montagem completa. As miniaturas dos temas copiam superficialmente a pista, mas desenharPistaPequena e desenharMiniatura só usam geometria e paleta. Gerar código e salvar enviam a definição.
- testar reanalisa, valida, transforma checkpoints em coordenadas do mundo e completa a pista original antes de chamar o callback. Em externo.js, aoTestar garante a análise efetivamente escolhida. Chave diferente, nula ou erro de campo levam à montagem nova com lados. O 2D simples usa geometria. O 3D usa desenharRampa em desenho.js. Recomeçar, trocar checkpoint e alternar 2D/3D usam teste.pista já pronta.
- Em fisica.js, criarSimulacao copia os lados em Int8Array, inclusive no preparo compartilhado de preparar-pista. Rampas e saltos leem esse vetor. A mescla worker-testar envia a pista completa no primeiro postMessage de abrirMotorDoTeste. O Worker chama criarSimulacao, preserva a pista ao recomeçar e recebe outra na próxima abertura. A recuperação local e a batalha também usam teste.pista. A cópia estruturada não transporta o WeakMap.
- Sem reuso na v2.97, testar passa a definição e aoTestar sempre remonta. A versão direta de direta.sh dispensa os imports e as duas chamadas. Ao mesclá-la com reuso-editor, o conflito é a atribuição de analise em reanalisar contra o bloco de montagemCompleta. Preserve o reuso com lados false e garanta os lados nas duas entregas. Aplicar o commit empilhado isoladamente sobre a v2.97 também conflita nos imports e no callback.

## Protocolo

lados.mjs compara as definições oficiais, os JSON de teste e estresse e as sondas das referências. Para cada uma, verifica o vetor imediato e o adiado contra a v2.97, inclusive nas mesclas com lados-faixas e com as 15 branches. Repete a chamada e verifica a identidade do vetor. Os nove códigos são lidos nos dois modos.

O navegador abre Tudo Caro e 198 canhões pelo código. A Cima4 tem 276 peças e excede o limite de 200. A bancada expõe a função abrirDefinicao já usada pelo editor. O giro usa E com um canhão selecionado, o histórico usa Ctrl+Z e Ctrl+Y. Outro Ctrl+Z restaura a geometria válida antes de Testar. Na Cima4 a área também excede o campo. O ensaio confirma primeiro a recusa e só então filtra o erro de campo em conferirCampo na página de prova. A análise bruta continua com o erro, então aoTestar remonta a Cima4. Esse clique é uma simulação da abertura fora do limite. A aplicação pública não oferece essa corrida.

Cada tomada usa Chromium novo em X11, viewport 1280 × 720, DPR 1. O script injeta a semente 123456789 antes dos módulos. Os quadros são comandados pela bancada. Para imagem e corrida, o relógio de desenho fica em 1000 ms. A primeira pintura do Testar acontece com a física pronta no passo zero. O SHA-256 cobre o RGBA integral do editor, do Testar simples e do primeiro quadro após escolher 3D. A referência V é a v2.97 publicada. Qualquer hash ausente das cinco tomadas V exige ampliar a referência para pelo menos 300 antes de reconsiderá-lo.

Na corrida, a troca de tema permanece após o histórico. A prova clica em Testar e Largar com 1.000 bolinhas. Com worker=1 usa as mesclas AW e BW, verifica a mensagem criar e consome os retratos até 3.600 passos, sem avanço especulativo além do alvo. A assinatura vem do próprio Worker. Em seguida volta ao editor, adiciona um checkpoint ao rascunho e confere a reabertura com 30 bolinhas e os mesmos lados.

O ganho usa relógio real, sem pintura dentro dos tempos síncronos. Cada trio alterna A/B/A′ e A′/B/A. A e A′ são reuso-editor. resumo.mjs toma as medianas separadas de M, B, ganho e ruído após calcular M=(A+A′)/2, ganho=100×(M−B)/M e ruído=100×|A−A′|/M por trio. Testar vai do clique ao retorno do manipulador, antes da carga assíncrona de Rapier.

## Resultado

**Reprovada no clique imediato.** Em Tudo Caro a base reaproveita os lados prontos. A candidata paga o cálculo inteiro no clique. Na Cima4 liberada pela bancada, a análise recusada pelo campo ainda exige outra montagem em aoTestar. Em 198 canhões a variação do clique ficou dentro do ruído.

| Prova | Resultado |
|---|---|
| Física da v2.97 | 57/57, 6.705 resumos |
| Lados e idempotência | 35 definições × 3 árvores. Nove códigos com recodificação idêntica e um código antigo fora do campo com leitura restrita à edição |
| Tudo Caro, 1.000 bolinhas × 3.600 passos | 351f0163 em A, B, AW e BW. Quatro reaberturas com 30 bolinhas |
| RGBA por perfil | 45/45 software e 45/45 RTX. Uma variante por caso |
| Mesclas | 15/15 e conjunta sem conflito |

| Pista | Ação | M ms | B ms | Ganho % | Ruído % |
|---|---|---:|---:|---:|---:|
| Cima4 | Abrir | 444,85 | 331,30 | 23,18 | 20,47 |
| | Girar | 290,35 | 244,00 | 15,96 | 25,12 |
| | Desfazer e refazer | 414,30 | 257,00 | 40,07 | 5,42 |
| | Testar com campo liberado | 174,90 | 329,50 | −118,81 | 18,19 |
| Tudo Caro | Abrir | 507,40 | 329,90 | 37,41 | 8,43 |
| | Girar | 355,55 | 185,10 | 47,94 | 13,29 |
| | Desfazer e refazer | 478,30 | 212,20 | 55,63 | 19,38 |
| | Testar | 25,65 | 211,00 | −701,95 | 18,04 |
| 198 canhões | Abrir | 763,80 | 790,00 | 9,15 | 6,04 |
| | Girar | 653,80 | 616,50 | 6,73 | 7,98 |
| | Desfazer e refazer | 1083,50 | 877,00 | 15,47 | 2,47 |
| | Testar | 370,00 | 394,80 | −5,73 | 20,36 |

O load1 variou de 20,58 a 46,87 nos trios. Uma tomada não carregou o editor antes de medir. Os dois últimos trios, Tudo Caro e 198 canhões da rodada 7, foram retomados com INICIO=7 e espera explícita pela inicialização. Nenhuma tomada com tempos foi descartada. A mediana dos ganhos pareados pode ter sinal diferente da comparação das medianas de M e B, como na abertura com 198 canhões. Os dados de cada tomada estão em dados/.
