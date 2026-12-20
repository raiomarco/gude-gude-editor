# Para reproduzir a experiência rejeitada depois da coleta de lixo do Git.
set -euo pipefail
t=$1 a=$2
export GIT_INDEX_FILE="$t/indice-experimental"
git read-tree d0b95ec
git apply --cached "$a/fracionario.patch"
arvore=$(git write-tree)
[[ $arvore = e8b6fe778ae34d72640ee553ec9a658770a1300a ]]
echo "$arvore"
