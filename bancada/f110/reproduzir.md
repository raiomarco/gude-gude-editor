# Repetir a F110

No surge, executar da raiz da branch com os objetos históricos disponíveis, a bancada da R8b-2 em `ed15733`, Chromium 1255 do Playwright, Node, Python com NumPy e Pillow, jq, Xvfb, Vulkan NVIDIA e systemd de usuário. A pasta temporária deve estar livre. Os arquivos de resultados no diretório de trabalho serão regenerados, portanto usar um worktree próprio.

```bash
t=$(mktemp -d /tmp/gude-prova-f110.XXXXXXXX)
mkdir -p bancada/f110/dados
bash bancada/f110/preparar.sh "$t"
systemd-run --user --unit=gude-f110-fila --collect --working-directory="$t" \
  /usr/bin/bash "$PWD/bancada/f110/fila.sh" "$t"
```

A [fila](fila.sh) espera a unidade anterior e confere o número de registros. A própria unidade de cálculo usa a trava e o registro da R8b-2, renomeados para F110, com limite de load1 de 60. O navegador tem escopo separado, 4 GiB e CPUs 8–15. Os JSONL ficam em `$t/e` durante a execução e são compactados ao final de cada etapa. Verificar o diário da fila e as contagens antes de incorporar os dados. Em uma repetição independente, usar um destino limpo para as imagens.

```bash
cd bancada/f110
cp -r "$t/e/rgba" dados/
cp -r "$t/e/fontes" dados/
python3 -I conferir.py "$t"
python3 -I conferir-sonda.py > dados/sonda.tsv
OPENBLAS_NUM_THREADS=1 python3 -I pixels.py "$t" > dados/pixels.tsv
```

Para conferir somente as evidências salvas, basta executar o trecho abaixo da raiz do repositório. Nenhum navegador é necessário.

```bash
t=$(mktemp -d /tmp/gude-conferencia-f110.XXXXXXXX)
mkdir "$t/base"
git archive d0b95ec | tar -xC "$t/base"
git archive ed15733 bancada/r8b-2 | tar -xC "$t"
cd bancada/f110
python3 -I conferir.py "$t" --original
python3 -I conferir-sonda.py | diff - dados/sonda.tsv
OPENBLAS_NUM_THREADS=1 python3 -I pixels.py "$t" | diff - dados/pixels.tsv
git diff --exit-code -- dados/frequencias.tsv
```

O verificador confere a identidade de perfil e o digest dos estados fornecidos pela R5, os totais por série, os hashes por índice e os arquivos de pixels. As séries de aceite usam somente a árvore de controle. A sonda é diagnóstica e fica fora das frequências. O arquivo de frequências tem uma linha por variante e por quadro variável. Um traço na coluna de uma série indica quadro fora do prefixo. O verificador não afrouxa a regra por proximidade de pixels.
