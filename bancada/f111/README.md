# F111 · GUDE GUDE v2.97

Ensaios do porte 17 em `7bf25bc`, do 14 em `389067e` e do trio com 13 em `1fe4434`. Referência do autor em `d0b95ec`. Só mudam os arquivos desta auditoria.

## Mesclas

O [registro](dados/mesclas.txt) traz os SHAs completos e as árvores de cada `git merge-tree --write-tree`. Sem conflitos nos três pares internos, nos 18 pares com os portes 4, 8, 9, 11, 22 e 23, no trio com cada um deles e na sequência dos nove. O trio é `c9a050466793d6ae8b7baf68c9cab038635286f9`. A árvore final dos nove é `c7f38f71158c6adf5a64c1834d610afd6775aeb0`. Os nove juntos passam só pela prova de mescla.

A preparação usa a R8b-2 de `ed15733`, o diferencial da R8b-1 de `ddead52` e as referências de `39535c1`. O [controle com Worker](dados/controle-worker.txt) é independente do porte 17 e coincide com o da F110 em `52349b8`.

## Reprodução no surge

Na raiz desta auditoria, com o histórico disponível, Node 26, Chromium do Playwright 1255, Xvfb, Vulkan NVIDIA, jq e Python 3. Cada etapa espera a anterior e registra a carga sob a trava comum. O navegador roda em escopo de 4 GiB, CPUs 8–15. O diretório de destino precisa estar vazio.

```bash
t=$(mktemp -d /tmp/gude-f111-ensaio.XXXXXXXX)
d="$PWD/bancada/f111"
bash "$d/preparar.sh" "$t"
bash "$d/fila.sh" "$t" inicial dirigida serie
python3 -I "$d/conferir.py" "$t/e" --frequencias 2>"$t/frequencias.tsv"
```

Use `--inicial` ou `--dirigida` no verificador para encerrar após a etapa correspondente. A série de imagem retoma pelos casos concluídos. O comparador conserva os RGBA ou PNG de cada variante antes do reteste. Quando um hash da candidata falta na base, a bancada repete 300 tomadas em trios de páginas no mesmo Chromium e, se o hash continuar ausente, mais 300 isoladas. A composição HTML exige foco e roda isolada. A contagem de cada quadro inclui apenas as tomadas que o atingiram.
