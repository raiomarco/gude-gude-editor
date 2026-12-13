# F100 · Diagnóstico do Testar na v2.95

O porte `v295/diagnostico-testar-2` tem um único commit, `dda352a96b130ee4f7cbedc3939a717850e48a49`, filho de `b340a53`. São 69 inserções e 21 remoções em dois arquivos. A diferença para o primeiro porte, `ac0b1d2`, é de seis inserções e duas remoções. [Leitura do fork](evidencias/readback.tsv) · [Diff](evidencias/diff-stat.txt)

## Reprodução da A17

| Cena | v2.95 · b340a53 | Primeiro porte · ac0b1d2 | Correção · dda352a |
|---|---|---|---|
| Recomeçar na carga com 30 bolinhas | 2 mundos, X 2849,6, zoom 0,547661, RGBA c19d4377 | 1 mundo, X 1359, zoom 0,256301, RGBA 2f189028 | 1 mundo, X 2849,6, zoom 0,547661, RGBA c19d4377 |
| Contexto perdido e recuperado antes do Rapier | Aviso de carga, depois 1 desenho | Aviso de desenho, depois 0 desenhos e erro oculto | Aviso de desenho, depois 1 desenho idêntico à base, sem erro |
| Três tentativas sem WebAssembly | Erro de carga no Testar, 1/1/1 callbacks ao voltar | Aviso no editor, 2/3/4 callbacks | Aviso no editor, 1/1/1 callbacks |
| Sem Canvas, abrir, voltar e abrir | O primeiro aviso some ao montar. O segundo aparece. 1 callback por abertura | Só o primeiro aviso aparece. 0 callbacks | Ambos os avisos aparecem. 0 callbacks |

- A primeira montagem cancelada era quem enquadrava as bolinhas. O pedido de manter a câmera só vale se já houver simulação. Na cena de reinício e na recuperação do contexto, as três versões agendaram um callback por quadro.
- O aviso desaparecia quando o Rapier terminava, mas a marca de erro impedia o desenho. A abertura ainda válida limpa a marca na retomada. O quadro seguinte confere o Canvas de novo.
- Sem WebAssembly, a v2.95 falha de forma assíncrona. O porte detecta a falta antes de entrar no Testar. Na recusa síncrona o quadro do editor já está na fila, então foi retirado o segundo agendamento.
- Sem Canvas, a falha chega antes de Recomeçar. A marca do erro anterior bloqueava o aviso seguinte. Cada abertura agora começa sem essa marca. O diagnóstico precoce impede um ciclo sem tela.
- O porte da v2.9 `e3722c9` já tinha o mesmo bloqueante. A v2.9 `a174470` deu os mesmos dois mundos, câmera e hash da v2.95. O porte deu um mundo, câmera e hash iguais aos de `ac0b1d2`. Nenhum dos dois foi alterado.

[Dados da A17](evidencias/a17.log) · [Roteiro](roteiros/a17.mjs). Chromium em janela Xvfb com Rapier real. O teste controla a conclusão do import, a fila de quadros, o relógio, a semente e as falhas de API. A perda do contexto é simulada por isContextLost. A cena original usa 1200 × 800, barra até 50 px, reta de 3000 px e bandeira em (2900, 0). Cada captura lê o Canvas inteiro e calcula SHA-256 de RGBA. A câmera vem do desenho Simples ou da chamada ao desenho 3D. Os controles A/A e a candidata coincidiram em 21 quadros, três em cada uma das sete posições. São a primeira montagem após Recomeçar durante a carga, um zoom pela roda seguido de novo Recomeçar e a troca para 3D. As seis posições da Maratona e Tudo Caro usam DPR 2 e a reta usa DPR 1.

## Provas dirigidas

- [GPU](evidencias/gpu.log) · Chromium 159, ANGLE Vulkan na RTX 4090 Laptop, Canvas e raster acelerados, pixel vermelho lido de volta.
- [Física](evidencias/fisica.log) · 44/44 casos e 6/6 sondas contra os arquivos de referência de b340a53 em `bancada-2.95`, commit `6b8e269`.
- [Checkpoints](evidencias/checkpoint.log) · seis comparações de 30 bolinhas, posições iniciais e 300 passos por bandeira por Object.is.
- [Diagnósticos](evidencias/diagnostico.log) · 14 cenários nas duas versões, incluindo falha de rede, Wasm, Canvas, troca de modo e saída durante a carga.

## Integração

O [merge-tree](evidencias/merge-tree.tsv) passou em 13/16 pares, ou 13/15 excluindo o porte substituído. Há conflito em externo.js com o primeiro porte e com worker-testar-a4. Com reuso-editor há conflito em editor.js e externo.js. A combinação com Worker é temporária, limitada às provas. A [resolução](roteiros/unir-diagnostico.py) adapta a da R6b-3, verifica a existência da simulação antes de fechar o motor e limpa o erro após o carregamento válido. As [identidades](evidencias/arvores.txt) estão na ordem base, primeiro porte, correção, Worker A4 e árvore combinada.

## Matriz de imagem

Os roteiros partem de `e4d1667:bancada/r6b3/roteiros`. O [pareamento](roteiros/parear.py) usa, em cada combinação de raster, DPR e custo, os mesmos controles síncronos de b340a53 para comparar a candidata sem Worker e a árvore com Worker. Os registros identificam o motor de cada tomada. A R5 preserva o intervalo real de 200 ms nas cenas F52 da RTX. A bateria de seis cortes compara a abertura e mais 93 quadros por pista, com a câmera seguindo uma bolinha e parada junto ao piso. O [verificador](roteiros/verificar.mjs) exige os totais por perfil, confere a câmera e o estado e verifica a presença de cada hash da candidata entre os controles do mesmo quadro.

| Bateria | RTX | Software | Total |
|---|---:|---:|---:|
| R5 | 3.136 | 3.136 | 6.272 |
| Seis cortes | 1.504 | 1.504 | 3.008 |

Os 9.280 quadros coincidiram em RGBA, câmera e estado, sem variantes de hash. Cada bateria cobriu os 16 perfis de RTX e SwiftShader, DPR 1 e 2, custo de 2 e 9 ms, com e sem Worker. A [verificação final](evidencias/verificacao.json) leu os arquivos da auditoria e confirmou os totais. A preparação repetida a partir dos roteiros publicados reproduziu a árvore com Worker e os dois roteiros gerados byte a byte.

As [21 etapas](evidencias/etapas.tsv) terminaram com código zero. Os [registros de carga](evidencias/carga.tsv) mostram a etapa, a carga de um minuto na entrada e a hora de conclusão em Brasília. A maior carga de entrada foi 24,75.

## Reprodução

No checkout de auditoria do fork com a ref local v295/diagnostico-testar-2 apontando para dda352a, use um diretório novo e execute em série.

```bash
t=/tmp/gude-f100-repro
r="$PWD/bancada/f100/roteiros"
mkdir -m 700 "$t"
cp -R "$r" "$t/roteiros"
bash "$r/preparar.sh" "$t"
systemd-run --user --unit=gude-f100-repro --collect --wait --working-directory="$PWD" \
  /usr/bin/bash "$r/rodar.sh" "$t" gpu diagnostico fisica checkpoint a17 r5 seis-cortes
node "$r/verificar.mjs" "$t/evidencias"
```

O [controle de carga](roteiros/carga.sh) usa a trava compartilhada, exige carga de um minuto até 60 e espera não haver outra rodada do GUDE. O navegador usa Xvfb próprio e um escopo de 4 GiB. O roteiro de reprodução grava os resultados no diretório temporário e não publica nada.
