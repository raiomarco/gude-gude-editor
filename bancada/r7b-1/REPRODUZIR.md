# Como repetir a R7b-1

Use um clone do fork com o histórico das auditorias da bancada e a branch local `bancada-2.9` apontando para `240b787`. O ambiente desta rodada no surge tem Node 26.15, Python 3, Chromium do Playwright 1255, Xvfb, Vulkan NVIDIA, jq, systemd de usuário e a fila compartilhada do GUDE. Os roteiros leem as árvores com Git. O servidor HTTP é local e cada navegador roda em escopo de 4 GiB.

A partir da raiz de aud/r7b-1 em uma pasta temporária nova, rode os comandos abaixo. O instalador monta as duas combinações em HEAD destacado. Os commits temporários dependem da hora da reprodução. Confira o hash da árvore em [mesclas.txt](evidencias/mesclas.txt). Para cada linha com revisão e árvore há também uma árvore avulsa depois do diff, que inclui o transporte do PR 17 em `97eb88f`.

```bash
set -eu
t=$(mktemp -d /tmp/gude-r7b1-XXXXXXXX)
bash bancada/r7b-1/roteiros/montar.sh "$t"
bash "$t/r/lancar.sh" "$t" fisica
```

Confira a conclusão da unidade de física antes da próxima etapa. A unidade roda as sete referências de `992da96` e os checkpoints de cada revisão. O produto fica em worktrees separados. Só as referências e os módulos de teste vêm da bancada. A série começa com os mundos simultâneos e inclui as medições em janelas com carga baixa.

```bash
journalctl --user -u gude-r7b1-fisica
bash "$t/r/lancar.sh" "$t" serie
```

Acompanhe `e/etapas.tsv` e o diário da unidade. O primeiro argumento de cada fase é o diretório temporário. Os perfis completos são retomáveis. Preserve os arquivos brutos de qualquer fase interrompida antes de recomeçar. O nome de cada lote identifica o roteiro, raster, DPR, custo e uso de Worker (w0 ou w1). Para repetir uma única fase use a mesma trava, com a série parada, por exemplo

```bash
systemd-run --user --unit=gude-r7b1-amostra --collect --working-directory="$t" \
  bash "$t/r/carga.sh" amostra bash "$t/r/perfil.sh" "$t" cortes rtx 2 9 1
```

O resumo roda no fim. Para verificar os registros publicados sem repetir o Chromium, na raiz da auditoria

```bash
python3 -I bancada/r7b-1/roteiros/verificar.py bancada/r7b-1/evidencias
python3 -I bancada/r7b-1/roteiros/tempos.py bancada/r7b-1/evidencias
```

Após conferir as provas e preservar os resultados, remova os worktrees com `git worktree remove` para 8, 9, 7, 89, 897, base, ref e aud. Descarte só o diretório temporário criado para esta execução.

## O que a instrumentação faz

- [Preparação](roteiros/preparar.sh) da F108 em `83759ac`, com os ganchos de câmera e queda da F85 e o fluxo da F90. [Ajustes desta rodada](roteiros/ajustar.py) usam a mesma modalidade de motor em cada controle e candidata. A fita de cortes acrescenta o transporte do comando de corte nos dois lados e pede o passo exato ao Worker, com a previsão suspensa. O jogo do autor não traz esse Worker.
- A [captura](roteiros/captura.mjs) intercepta o digest dos próprios bytes de getImageData, sem segunda leitura do canvas. Na primeira ocorrência do hash por cena, guarda os bytes em gzip em memória. Em caso de divergência, o [comparador](roteiros/comparar-imagem.mjs) verifica o SHA-256 dos bytes descompactados e grava os dois lados com dimensões no nome antes do reteste. As câmeras e estados têm comparação independente. Um hash ausente dos controles iniciais exige 300 controles da base no mesmo caso. Abertura avulsa só vale para o primeiro quadro.
- [Mundos](roteiros/mundos.mjs) reproduz o controle da R7a em três mundos e complementa a arena com um Worker de Node. A pista atravessa a fronteira por cópia estruturada. O controlador determinístico nasce dentro do Worker e retém 120 vetores por execução, nas quatro combinações de salto e CCD. Os portes que alteram o bundle também rodam com o bundle original para testar o caminho alternativo.
- [Tempo](roteiros/medir.js) usa três rodadas com ordem alternada, dois braços do autor e CPU 4× por CDP em ambos os perfis. A [largada](roteiros/reinicio.mjs) usa a última bandeira de cada pista, 30 bolinhas e o botão Recomeçar até o quadro do novo mundo. O primeiro reinício aquece e o segundo entra na conta. A Maratona em Simples usa 1.000 bolinhas, 1,5 s de aquecimento e 4,5 s de quadros com relógio real. O instrumento mede cada chamada de passo. O custo fixo de imagem não é aplicado aos tempos.
- Cada tomada registra load1 e a frequência de cada CPU permitida ao Chromium, antes, durante e depois. Uma leitura de load1 ≥ 10 exclui a tomada. O [resumo](roteiros/tempos.py) usa a média A e A2 por rodada como base, o módulo da diferença entre A e A2 dividido por essa média como ruído, e a mediana das variações percentuais pareadas. Os níveis absolutos são medianas independentes. Os tempos de passo são médias das chamadas em cada tomada. As frequências são observações do sistema, sem normalização.
