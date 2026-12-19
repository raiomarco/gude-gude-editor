# Reprodução da F109b no surge

## Conferir o acervo

Na raiz da auditoria, com Node 26, execute `node bancada/f109b/conferir.mjs`. O programa valida as 48 séries, o estado, as câmeras, os controles, a origem das páginas e os hashes dos RGBA reconstruídos. A saída JSON distingue os hashes ausentes nas primeiras tomadas, os reproduzidos em controles e os exclusivos. A saída com código 1 e JSON completo indica exclusivas. Uma exceção ou JSON ausente indica erro de conferência. Durante a coleta, `--parcial` dispensa a pasta de RGBA e os perfis ainda pendentes.

- `dados/frequencias.tsv` conta as tomadas da base por perfil, caso, índice e hash nos quadros com variação, inclusive nos lotes extras de páginas novas. Exclui as repinturas e as fitas instrumentadas da sonda.
- `dados/ausentes.tsv` enumera cada ocorrência que disparou a busca de 300 tomadas. O campo acertos300 usa só esse primeiro lote. As colunas seguintes separam as tomadas adicionais em páginas novas (até a porteira ou integrais), as repinturas e os quadros originais das fitas de diagnóstico. Índices começam em zero, com a abertura em zero.
- `dados/imagem/rgba/indice.tsv` registra cada imagem salva, o arquivo completo usado como referência de compressão ou um traço, e o número de canais substituídos. O leitor de `rgba.mjs` reconstrói cada variante sem perda e calcula o hash dos bytes inteiros. O roteiro captura RGBA quando detecta diferença no trio ou contra o primeiro trio. Os quadros iguais não exigem cópia dos pixels.
- Para os tempos e a memória, use `node bancada/f109b/resumir.mjs` e compare com `dados/ganho.tsv`. O critério pareado está em [GANHO.md](GANHO.md).
- Para as mesclas, use `bash bancada/f109b/mesclas.sh` e compare com `dados/mesclas.tsv`. O roteiro consulta as branches locais v297 e os nove heads origin/pr. Para reproduzir uma linha antiga, use `git merge-tree --write-tree` com os SHAs das colunas 2 e 4, na ordem da tabela.

## Rodar de novo

Use uma cópia de trabalho descartável da auditoria com o histórico completo do fork, o ambiente do surge e o destino /tmp/gude-f109b livre. Preserve os dados originais fora da nova coleta. Na cópia descartável, deixe em bancada/f109b/dados apenas mesclas.tsv. A preparação reconstrói os objetos de mescla com o Worker, incluindo os que o Git ainda não tem na cópia. Exige os commits d0b95ec, 39535c1, 6035693, 3210199, 4b6a906, 7bf25bc e os quatro portes, além do histórico usado pelos roteiros da F111 e da R8c.

Use Bash, Node 26, Python 3, jq, Xvfb, Playwright Core do ambiente Codex, Chromium 1255 e Vulkan NVIDIA, com as CPUs 8 a 15 e 28 disponíveis. A partir da raiz, verifique a carga e rode `bash bancada/f109b/preparar.sh`. Depois execute uma unidade por vez, aguardando o término de cada uma e conferindo o log correspondente em /tmp/gude-f109b. Todas as unidades usam o registro comum de carga.

1. `bash bancada/f109b/unidade.sh fisica` compara com as referências em 39535c1.
2. `bash bancada/f109b/unidade.sh imagem` executa a paridade, a arena, os seis cortes e a F73. No intervalo entre perfis tenta a medição de ganho abaixo de 10 de carga e as repinturas de casos pendentes. A primeira arena e o primeiro perfil de cortes da coleta original usaram seis páginas simultâneas, como em fa80c03f. O roteiro atual usa dois trios em todas as séries.
3. Se faltar o marcador software.ok no diretório de trabalho, use `bash bancada/f109b/unidade.sh ganho` com carga abaixo de 10. Uma interrupção por carga conserva os trios válidos. Verifique também se existe o marcador falha-repintura e consulte repinturas.log antes de fechar.
4. Recalcule `node bancada/f109b/resumir.mjs > bancada/f109b/dados/ganho.tsv 2> bancada/f109b/dados/faixas.txt`. Execute `bash bancada/f109b/unidade.sh fechar` para empacotar os RGBA, verificar os dados e gerar as tabelas. A conferência de mesclas exige os mesmos heads da tabela original.

A unidade pula séries já compactadas. Uma retomada de série parcial usa R8_RETOMAR e conserva o log anterior. Antes de retomar, confira em etapas.tsv e nos arquivos JSONL se houve interrupção durante um caso. O conferidor exige todas as fitas e as quantidades exatas de controles. A execução de terceiros não cria o marcador local publicar-auditoria e não faz push.

Se o Chromium 1255 tiver saído do cache, depois da preparação rode `bash bancada/f109b/unidade.sh navegador` antes das medições. O roteiro baixa o Chrome for Testing 159.0.8154.6 oficial na pasta temporária, confere o SHA-256 do pacote e a versão, e aponta os lançadores para a cópia privada. O navegador da segunda unidade de imagem veio desse pacote. A primeira unidade usou a mesma versão pelo cache do Playwright.
