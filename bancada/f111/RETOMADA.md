# Pausa para o reboot do surge

**Atualização de 15/12, 21h46.** A série 18 está completa. Os números da pausa abaixo são históricos. Ao encontrar o arquivo completo, o roteiro confere o prefixo e mantém o restante. A fila pula todas as séries concluídas no TSV.

**15/12/2026, 20h36min50s, horário de Brasília.** A liderança pediu a parada. As unidades da F111 foram encerradas com `systemctl --user stop` e o registro de carga saiu. O SIGTERM do serviço e o fechamento do Chromium são intencionais. Não houve reprovação da candidata. O veredito de publicação continua pendente.

## Ponto exato

- Física, montagem, transporte, quedas, recuperação, saída para a lista e mesclas concluídos. As [17 séries completas](dados/etapas.tsv) somam 13.906 comparações. As 12 séries RTX em DPR 1 fecharam, assim como as três séries SwiftShader em DPR 1 a 2 ms sem Worker e R5 e cortes no mesmo perfil com Worker.
- Série 18 de 48, `f73-software-1-2-w1`, SwiftShader em DPR 1, 2 ms, com Worker. O [bruto intacto](pausa/f73-software-1-2-w1.jsonl) contém 36 linhas. As primeiras 19 registram o ambiente e três casos completos de 1280 × 720, Maratona normal e com queda e Tudo Caro normal. São 243 comparações adicionais iguais nos dois controles e na candidata, conferidas pela retomada. As últimas 17 linhas são erros de navegador fechado pela parada. O primeiro caso a refazer é `tudo-caro-queda-1-1280x720`. Faltam 17 casos dessa série e outras 30 séries inteiras. Restam 27.387 das 41.536 comparações.
- [Frequências](dados/frequencias.tsv) das séries completas. Em SwiftShader, DPR 1, 2 ms, com Worker, composição HTML a 759 px, quadro 6 (Recomeçar), a base produziu a imagem do trio 13 vezes em 302 e a outra 289 vezes. Os dois PNG estão em [rgba](dados/rgba). Os cinco índices variáveis da RTX têm por enquanto cinco controles cada. O trio bateu com a primeira tomada nos cinco. A etapa `controles` ainda precisa completar pelo menos 300 tomadas por índice variável, inclusive onde só o A/A oscilou.
- O [comando de recuperação](retomar.sh) foi ensaiado até a validação dos 243 quadros em pasta vazia com `--so-preparar`. Nenhuma prova depende do conteúdo antigo de /tmp.

## Retomar depois do reboot

No surge, em Bash, com o histórico do fork disponível. Este bloco cria um worktree novo do registro remoto, sem trocar a branch do checkout principal. Use o bloco uma vez. O comando de lançamento retorna antes do fim das provas.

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
until ! systemctl --user is-active --quiet gude-f111-fila.service; do sleep 30; done
journalctl --user -u gude-f111-fila -u gude-f111-serie -u gude-f111-controles -n 30 --no-pager
python3 -I bancada/f111/conferir.py "$raiz/p/e" --frequencias 2>"$raiz/frequencias.tsv"
```

O roteiro monta as mesmas árvores, compara o manifesto e o Worker de controle, descompacta os dados, verifica os SHA-256, reconstitui só o prefixo válido da série 18 e chama `fila.sh` com `serie controles`. O arquivo de etapas pula as 17 séries encerradas. A F73 usa `R8_RETOMAR` para pular os três casos prontos. Cada unidade pesada espera carga elegível, registra o PID e remove sua linha ao sair. Se a fila parar antes da conclusão, confira o diário e os arquivos de erro. Para continuar na mesma pasta já preparada, use `bash bancada/f111/fila.sh "$raiz/p" serie controles` sem recriar o diretório.

Preservar os brutos da pausa. A cada etapa conferida, copiar os novos JSONL para `bancada/f111/dados` usando `gzip -nc` e o sufixo `.jsonl.gz`, inclusive a série 18 quando completa, mais as imagens e o TSV de etapas. Manter as tomadas adicionais em `dados/controles`. Conferir com `--parcial` durante a série e sem esse argumento no fim. Atualizar as frequências e o relatório, fazer commit só de `bancada/f111` e enviar exclusivamente com `git push origin HEAD:refs/heads/aud/f111`. Não publicar os portes antes de fechar a matriz e os controles.
