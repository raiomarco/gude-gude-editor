# Retomada da F111 após a manutenção do surge

> **Registro histórico.** A retomada abaixo partiu de `a585e19` e terminou em 16/12/2026 às 12h59 (Brasília). Para conferir as 48 séries e os controles concluídos, veja o [relatório final](README.md).

**16/12/2026, 3h15, horário de Brasília.** A fila parou no horário combinado para a manutenção do T3. O encerramento com `systemctl --user stop` gerou SIGTERM, saída 143 da série e erros de navegador fechado. As unidades saíram e a fila de carga ficou sem registro da F111. O veredito segue pendente para 13 em `1fe4434`, 14 em `389067e` e 17 em `7bf25bc` sobre `d0b95ec`.

## Ponto exato

- As [47 séries completas](dados/etapas.tsv) somam 39.866 comparações. Física, montagem, transporte, quedas, recuperação, saída para a lista e mesclas estão conferidos. As 24 séries RTX, as 12 SwiftShader em DPR 1 e 11 das 12 SwiftShader em DPR 2 fecharam. Veja o [relatório por perfil](README.md).
- A série 48, `f73-software-2-9-w1`, roda em SwiftShader, DPR 2, 9 ms, com Worker. O [bruto de 40 linhas](pausa/f73-software-2-9-w1.jsonl) tem SHA-256 `b1cd258370c3f3c43c5e6aa72c11d16dee6f5c59da5f8e1465af8584e2c388e6`. As primeiras 19 linhas trazem o ambiente e três casos completos de 1280 × 720, Maratona normal e com queda e Tudo Caro normal. São 76 + 91 + 76 comparações idênticas nos dois controles e no trio. As linhas 20 a 23 têm apenas as duas tomadas da base do quarto caso. As últimas 17 são erros de navegador fechado na parada.
- **Retomar em `tudo-caro-queda-2-1280x720`**, com as duas tomadas da base refeitas. A soma válida é 40.109 de 41.536. Faltam 17 casos, 1.427 comparações, e a etapa `controles`.
- [Frequências por índice e SHA-256](dados/frequencias.tsv). Os dez índices variáveis da RTX precisam de 300 tomadas adicionais por caso, inclusive quando o trio coincidiu com a primeira tomada. São cinco em DPR 1 e cinco em DPR 2. Em SwiftShader DPR 1, 2 ms, com Worker, a composição HTML a 759 px no quadro 6 já conta 302 tomadas da base, 13 iguais ao trio e 289 da outra variante. As [17 imagens](dados/rgba) foram conferidas. Toda nova divergência precisa dos PNG ou RGBA antes do reteste. Nos controles adicionais usar três páginas concorrentes, exceto na composição HTML que exige foco.
- A pausa de 15/12 antes do reboot está no [bruto da série 18](pausa/f73-software-1-2-w1.jsonl). A série 18 foi concluída às 21h46 de 15/12. O roteiro confere os dois prefixos sem substituir séries já completas. O ensaio em diretório vazio com `--so-preparar` confirmou as 47 séries e restaurou exatamente as primeiras 19 linhas da série 48. Nada depende do conteúdo anterior de /tmp.

## Retomar no surge

No Bash, com o histórico do fork disponível, execute o bloco uma vez. Ele cria um worktree novo sem trocar a branch do checkout principal. O lançamento da fila retorna antes do fim das provas. Acompanhe até a saída de todas as unidades.

```bash
set -euo pipefail
cd /home/raiomarco/ext/github/gude-gude-editor
git fetch origin refs/heads/aud/f111:refs/remotes/origin/aud/f111
raiz=$(mktemp -d /tmp/gude-f111-volta.XXXXXXXX)
echo "$raiz"
git worktree add --detach "$raiz/aud" origin/aud/f111
cd "$raiz/aud"
mkdir "$raiz/p"
bash bancada/f111/retomar.sh "$raiz/p"
until ! systemctl --user is-active --quiet gude-f111-fila.service; do
  timeout 30 tail -f /dev/null || test "$?" = 124
done
journalctl --user -u gude-f111-fila -u gude-f111-serie -u gude-f111-controles -n 30 --no-pager
systemctl --user list-units 'gude-f111-*' --all
python3 -I bancada/f111/conferir.py "$raiz/p/e" --frequencias 2>"$raiz/frequencias.tsv"
```

O [roteiro](retomar.sh) monta as mesmas árvores, compara o manifesto e o Worker de controle, descompacta os dados, verifica os SHA-256, recupera o prefixo e chama `fila.sh` com `serie controles`. O TSV pula as 47 séries encerradas. A F73 usa `R8_RETOMAR` para pular os três casos prontos. Cada unidade pesada espera carga elegível, registra o PID e remove sua linha ao sair. Se a fila parar antes da conclusão, confira o diário e os arquivos de erro. Para continuar na mesma pasta preparada, use `bash bancada/f111/fila.sh "$raiz/p" serie controles`.

Preserve os dois brutos das pausas. A cada etapa conferida, copie os novos JSONL para `bancada/f111/dados` usando `gzip -nc` e o sufixo `.jsonl.gz`, inclusive a série 48 quando completa, mais as imagens e o TSV de etapas. Mantenha as tomadas adicionais em `dados/controles`. Use `--parcial` para conferir a série antes de concluir os controles, sem incluir arquivos de controles ainda em gravação. No fim confira sem esse argumento tanto os dados de execução quanto a cópia compactada. Atualize as frequências e o relatório, faça commit só de `bancada/f111` e envie cada etapa exclusivamente com `git push origin HEAD:refs/heads/aud/f111`. A publicação dos portes aguarda a matriz e os controles.
