# Reproduzir a F131 no surge

Use Node 26, Git com o histórico do fork, Python 3, jq, Xvfb, systemd de usuário, Vulkan NVIDIA, Playwright Core do ambiente Codex e CPUs 8 a 15. Trabalhe na raiz de uma cópia descartável. Para conferir o acervo pronto, execute `node bancada/f131/conferir.mjs`. Um JSON completo com código de saída 1 indica exclusivas. Uma exceção indica erro nos dados. Durante a coleta, use `--parcial`.

## Árvores

A primeira mescla da v2.97 avançou diretamente até o head de codificar. Cada linha de [mesclas.tsv](dados/mesclas.tsv) contém o commit de merge seguinte, seus pais, a árvore, o instante Unix e a mensagem. [mesclar.sh](mesclar.sh) refaz cada árvore com git merge-tree e reconstrói o objeto de commit exato para que o servidor dos ensaios possa usar git show. Não move branches. [grade.tsv](dados/grade.tsv) permite repetir cada verificação de conflito com `git merge-tree --write-tree` seguido dos hashes das colunas 2 e 3.

## Nova coleta

Preserve o acervo fora da cópia. Na cópia descartável, mantenha somente grade.tsv e mesclas.tsv em dados. Comece com /tmp/gude-f131 livre. Confira uptime antes de cada unidade e aguarde a anterior sair. O lançador também espera carga até 60 e registra a unidade sob flock com limpeza no encerramento. Logs em /tmp/gude-f131. Não use o marcador de publicação.

```bash
bash bancada/f131/preparar.sh
bash bancada/f131/unidade.sh navegador
bash bancada/f131/unidade.sh fisica
bash bancada/f131/unidade.sh batalha
bash bancada/f131/unidade.sh imagem
bash bancada/f131/unidade.sh repinturas
```

A preparação usa os roteiros da F111 e R8c, a bancada de física 39535c1 e adapta a F109b cc29dde0. A repintura imediata segue a F121, com a chamada integral ao desenho antes de a simulação avançar. O Chrome for Testing 159.0.8154.6 é verificado por SHA-256. Cada perfil roda em Xvfb, com escopo de navegador de 4 GiB. O renderer, o canvas, o raster, a versão e as árvores estão no início dos JSONL.

Cada caso compara duas páginas novas da base com uma da candidata. A base do Felps não tem Worker de física. A integração é a mesma nos dois modos e recebe worker=1 no modo com Worker. A prova confere estado e câmera efetiva por quadro antes de comparar os SHA-256 dos bytes RGBA. Se a base variar, entram mais três páginas. Um hash da candidata ainda ausente dispara mais 300 páginas da base. Somente quando todos os índices pendentes ficam entre a abertura e o terceiro quadro da porteira, a F73 ou os cortes podem terminar esses controles depois do terceiro quadro. As tomadas iniciais continuam integrais.

Os índices nos arquivos começam em zero. O arquivo frequencias.tsv mostra cada variante por série, caso e quadro. O arquivo ausentes.tsv separa os acertos nas 300 tomadas, em páginas adicionais e nas repinturas. A repintura mantém o estado e a câmera do quadro e reexecuta a função inteira da base. A intervenção que força a máscara da F130 não faz parte do conjunto aceito.

Na retomada, só entram novamente casos sem prova concluída. Antes de retomar, separe no diretório temporário os registros de erro e os casos incompletos do JSONL interrompido. Preserve o original para investigação. O conferidor exige contagens exatas.
