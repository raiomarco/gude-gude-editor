# Reprodução da F121

## Acervo

Use Node 26 na raiz da auditoria. A conferência de imagem reconstrói os arquivos RGBA sem perda, cruza os perfis com as árvores de código e valida os estados, as câmeras efetivas, o número de quadros e os controles. Ela recalcula as tabelas de ausências e frequências. O código de saída 1 acompanhado de JSON completo indica hashes exclusivos. Exceção ou JSON ausente indica erro de conferência.

```bash
node bancada/f121/conferir-camada.mjs
node bancada/f121/conferir-diagnostico.mjs
node bancada/f121/conferir.mjs
```

Compare as saídas, respectivamente, com `dados/resumo-camada.json`, `dados/diagnostico.tsv` e `dados/final.json`. O modo `--parcial` de `conferir.mjs` aceita séries e controles ainda pendentes e dispensa o arquivo de RGBA.

- `dados/imagem` contém uma fita JSONL compactada por série. Cada linha de prova é uma combinação de perfil e caso. A primeira tomada da base e a segunda correm em paralelo com a candidata. A barreira de captura compara SHA-256 e guarda os RGBA divergentes. No R5 de janela os bytes vêm do PNG decodificado, com o restante da interface incluído.
- `dados/frequencias.tsv` conta cada hash por quadro que variou. A coluna de tomadas inclui os lotes de páginas novas. As três páginas de cada sonda de repintura são contabilizadas à parte em `dados/ausentes.tsv`. Ali, acertos300 registra a busca dentro da R5. Nos cortes e na F73, entradas e acertosEntradas identificam o lote externo de 300. A coluna bytes indica preservação do RGBA original.
- `dados/imagem/repinturas` distingue a tomada original da sonda, as repinturas integrais e as fitas de páginas novas. A sonda da F117b adaptada da F109b repete a chamada imediatamente após o quadro alvo, antes de avançar a física. Confere a câmera efetiva, o passo, a fração, o instante e o resumo da fita. Cada trio faz até 150 repetições por página, depois até 900 se necessário. A busca para quando uma página reproduz o alvo. Quando falta uma repintura coincidente na primeira busca, entram 300 tomadas em páginas novas. Elas terminam após a porteira se todos os alvos pendentes estiverem nos índices 0 a 3.
- `dados/camadas.jsonl` mantém dimensões, contagem de obstáculos, renderer, três hashes e as três comparações diretas por pista e raster. A ordem é base × base, primeira base × candidata e segunda base × candidata. O laço examina os quatro canais de cada pixel do canvas completo. A camada é independente do DPR.
- `dados/diagnostico` compara a integração do Worker com e sem o recorte. A segunda passagem desativa o clearRect do passo zero em ambas as páginas de referência e na página da candidata. Essa sonda é independente do resultado oficial.

## Nova coleta no surge

Use cópia de trabalho descartável, na branch local aud/f121, com o histórico do fork e sem o acervo da execução anterior em bancada/f121/dados. A coleta registra commits locais por série. Não há publicação automática. Use /tmp/gude-f121 livre e crie esse diretório e bancada/f121/dados antes de começar. O roteiro de preparação parte de uma pasta vazia e deve ser executado uma vez.

A cadeia é a da F109b (cc29dde0), com F111 (4b6a906), R8c (3210199), referências da bancada (39535c1), Worker (7bf25bc) e os commits de apoio chamados pelos roteiros. O gerador da F111 exige acesso ao histórico completo. São necessários Bash, Git com merge-tree, Node 26, Playwright Core do ambiente Codex, pngjs, Python 3, jq, Xvfb, Vulkan NVIDIA, systemd de usuário, curl e unzip. O navegador privado tem SHA-256 do pacote 370601106c1b5619aae5f06f7a3fdc60836486135934779461e2a208d777f596.

Na raiz, aguarde o término bem-sucedido de cada unidade antes da próxima. Confira o log de mesmo nome em /tmp/gude-f121. O carregamento e a remoção da linha de carga passam pelo flock de carga.tsv.lock e o navegador roda em escopo de 4 GiB. Os perfis aguardam load1 de até 60. A matriz usa as CPUs 8–15 para RTX e 16–23 para software, com telas X distintas.

```bash
bash bancada/f121/unidade.sh preparar
bash bancada/f121/unidade.sh fisica
bash bancada/f121/unidade.sh camada
bash bancada/f121/unidade.sh imagem
bash bancada/f121/unidade.sh controles
bash bancada/f121/unidade.sh fechar
```

Na rodada arquivada, a etapa de controles da RTX começou depois de concluídas as 24 séries desse raster. A sonda de diagnóstico usou as CPUs do software já liberadas. A unidade de conclusão aguardou os dois grupos e reaproveitou as saídas existentes ao executar controles e fechar.

## Retomadas da coleta

O primeiro Xvfb do SwiftShader retornou erro no encerramento, após cinco provas completas em cortes com DPR 1 a 2 ms sem Worker. A retomada validou as cinco e manteve as imagens da rodada. Em seguida foram separados os números de tela. O primeiro lançamento de 9 ms desse raster aguardou uma nova tentativa porque a tela ainda estava ocupada. O roteiro atual espera a liberação. Na R5 da RTX, DPR 1 a 9 ms sem Worker, uma página de controle de Cima1 não carregou depois da tomada 218. A linha de falha está registrada como interrupcao. A retomada preservou a amostra e completou os controles exigindo o mesmo resumo de estado. Os três retornos iniciais estão em `dados/etapas.tsv`, seguidos pelos retornos finais de sucesso.

`retomar.sh` recebe rtx ou software. Use apenas após verificar o encerramento do raster e inspecionar a última fita. `retomar.mjs` serve especificamente para o erro de carregamento da R5 descrito acima. O conferidor rejeita casos incompletos e duplicações. Os rasters acelerados podem produzir frequências diferentes em uma nova coleta.

## Conferir as diferenças por pixel

Rode `node bancada/f121/exclusivas.mjs` na raiz para regenerar a tabela `dados/exclusivas.tsv` na saída padrão. O programa calcula o SHA-256 antes de examinar os bytes da primeira base e da candidata. A distância usa essa tomada específica. O veredito considera todas as variantes da base. Em `frequencias.tsv`, o traço indica que nenhuma candidata usou aquele hash. Para conferir o conjunto de arquivos em uma passagem, use `bash bancada/f121/unidade.sh validar` com /tmp/gude-f121 criado e aguarde a mensagem de validação no log. Os logs arquivados em `dados/logs` têm espaços finais removidos.
