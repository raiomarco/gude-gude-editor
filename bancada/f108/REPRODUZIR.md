# Reprodução da F108

Use o fork com os objetos indicados em [commits.txt](evidencias/commits.txt) e as referências históricas da bancada. A máquina de medição usa Node 26, Python 3, jq, Chromium 159 do Playwright, Xvfb e ANGLE em Vulkan NVIDIA. O perfil de software usa SwiftShader. Os executáveis, as CPUs e os caminhos são os do host da bancada.

Partindo da raiz do repositório com a revisão de aud/f108, reproduza em uma pasta nova.

```bash
set -euo pipefail
t=$(mktemp -d /tmp/gude-f108-XXXXXXXX)
git worktree add --detach "$t/aud" HEAD
mkdir "$t/evidencias"
cp -R bancada/f108/roteiros "$t/"
for par in base:b340a53 pr:50ccefe; do
  mkdir "$t/${par%:*}"
  git archive "${par#*:}" | tar xf - -C "$t/${par%:*}"
done
for id in zoom hover lados codificar; do
  ref=$(awk -v d="$id" '$1==d {print $2;exit}' bancada/f108/evidencias/mesclas.tsv)
  git worktree add --detach "$t/$id" "$ref"
done
bash "$t/roteiros/preparar.sh" "$t"
bash "$t/roteiros/mesclas.sh" "$t" > "$t/evidencias/mesclas.tsv" 2> "$t/evidencias/commits.txt"
bash "$t/roteiros/lancar.sh" "$t" fisica-zoom limite codigos paridade grupo
```

Aguarde a saída da unidade antes de iniciar o próximo lote. Confira o retorno de cada etapa na última coluna de `evidencias/etapas.tsv`. A física usa as seis referências da revisão 6b8e269 de bancada-2.95. O grupo distribui as seis referências de uma candidata por seis núcleos da mesma unidade e só então inicia a próxima candidata.

```bash
bash "$t/roteiros/lancar.sh" "$t" matriz
```

A matriz retoma perfis completos. Preserve as evidências originais antes de repetir um perfil com erro. O roteiro aproveita janelas com carga abaixo de dez entre etapas para medir em trios. Se o marcador `evidencias/medido` estiver ausente após a matriz, conclua o restante com a máquina calma.

```bash
if [[ ! -f "$t/evidencias/medido" ]]; then
  bash "$t/roteiros/lancar.sh" "$t" ganho
fi
```

Para a F108 houve ainda uma confirmação independente com 21 trios por velocidade na pista de 200 peças e 20 Ligações. Antes da verificação final, rode a unidade abaixo e aguarde o término. O roteiro de resumo gera a tabela dessa série à parte.

```bash
bash "$t/roteiros/lancar.sh" "$t" confirmar
# Após a saída da unidade
node "$t/roteiros/resumir.mjs" "$t" confirmar > "$t/evidencias/ligacao.tsv"
```

Após o término, faça a verificação independente dos logs.

```bash
node "$t/roteiros/validar.mjs" "$t" > "$t/evidencias/verificacao.json"
node "$t/roteiros/resumir.mjs" "$t" > "$t/evidencias/tempos.tsv" 2> "$t/evidencias/resumo.tsv"
for id in zoom hover lados codificar aud; do git worktree remove "$t/$id"; done
```

As comparações R5 e F85 usam como controle a v2.95 síncrona. Para os braços com Worker, o servidor lê a árvore de merge da candidata com 97eb88f sem alterar a branch. Os hashes são SHA-256 dos pixels RGBA. Os estados incluem as câmeras efetivas do desenho. No editor, a fita também resume seleção, conexões e câmera. O teste de peça recebe quatro movimentos do ponteiro sem botão antes do arrasto. O ciclo abre e reabre o Testar, aplica a rodinha e volta ao editor. A bateria de cortes percorre o tremor e a queda, com câmera seguindo e parada. O comparador herdado da bancada verifica o conjunto de hashes por quadro, com controles adicionais se necessário.
