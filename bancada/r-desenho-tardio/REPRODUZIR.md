# Reprodução no Surge

Use o histórico completo do fork, Node 26, ambiente Playwright Core do Surge, Chrome for Testing 159.0.8154.6, Xvfb e Vulkan NVIDIA. As entradas são os objetos Git indicados em roteiros/preparar.sh. A pasta /tmp/gude-rdt deve estar livre. Na raiz do repositório rode a preparação, depois uma unidade por vez, aguardando cada término pelo systemd do usuário. Confira uptime antes de cada unidade. O lançador limita as CPUs a 8–15, usa flock e retira o registro de carga no EXIT. Nenhum passo publica dados.

```bash
bash bancada/r-desenho-tardio/roteiros/preparar.sh
t=/tmp/gude-rdt
bash "$t/start" navegador bash "$t/chrome.sh" "$t"
bash "$t/start" fisica bash "$t/pre"
cd "$t"
bash start interface bash ui.sh
bash start ciclo bash ciclo.sh
bash start pagina bash pagina.sh
bash start imagem bash img
```

A montagem segue preparar.sh e o laço de perfis de imagem.sh da F109b em cc29dde. Usa F111, R8c, porteira.mjs, captura e comparar-imagem.mjs. O patch é exclusivo da bancada. Aplica o mesmo Worker 7bf25bc à base e à candidata com git merge-tree. As árvores 8ddccb2c e 32da46ba diferem apenas nos mesmos três arquivos da proposta. A chave legada candidata do ambiente contém o argumento posicional da F73. Os endereços de teste efetivos são base e b1 a b4, resolvidos pelas chaves base e arvores.

Para cada perfil, dois trios em páginas novas, cada um com uma base e duas réplicas da mesma candidata. Abertura em Simples com Rapier retido, três quadros na porteira e oito após largar, em 1280×720 CSS, mil bolinhas espalhadas, semente 123456789. O relógio virtual avança 16,75 ms na abertura após a microtarefa do vínculo. O Testar é chamado pelo gancho da bancada com a definição inteira, depois de inicializar Nova pista. Cima4 excede o limite de 200 blocos do código público. Esta prova mede o canvas do Testar, sem incluir o tempo de espera no início ou os controles HTML. As fitas guardam câmera efetiva, passos, poses e assinaturas. O comparador também exige igualdade de estado por quadro. Se A/A variar, adiciona três bases. Se algum hash continuar ausente, roda 300 bases adicionais, até a porteira quando suficiente.

A conferência oficial usa conferir.mjs comparar em 39535c1 com a candidata extraída sem alterações. O complemento pagina.mjs abre Cima1 pelo código e clica Testar para carregar Rapier. Reutiliza a instância de Rapier e os módulos da página para executar os casos do conferidor em uma simulação separada, com adaptadores para os serviços de Node. Os 57 casos não são 57 pistas coladas pela interface. Os arquivos pagina-a e pagina-b contêm os resultados completos e o confronto de cada versão com as referências de Node.

Os arquivos brutos ficam em logs/, dados/, pagina-*.jsonl, pagina-*.log, ui.jsonl e ciclo.jsonl na pasta temporária. No acervo, logs/ vira dados/fisica/ e os JSONL de imagem e de física da página são compactados com gzip -n. Para conferir o acervo e regenerar as tabelas, execute node bancada/r-desenho-tardio/conferir.mjs na raiz do repositório.

O conferidor imprime os totais antes de retornar 1 se houver imagens exclusivas. Uma exceção indica acervo inconsistente ou incompleto. O arquivo imagem.tsv conta tomadas da base por caso, incluindo as tomadas encurtadas quando o lote extra termina na porteira. As colunas de abertura e sequência contam quadros da candidata.

A coleta original antecipou os perfis de software com Worker durante o lote longo da RTX sem Worker. Ambos usaram as mesmas CPUs 8–15. A unidade de imagem salta séries já concluídas. Depois da matriz, para obter os bytes do hash majoritário no quadro 3, rode na pasta temporária a unidade adicional abaixo. A F109b nem sempre grava o RGBA da base quando apenas o segundo trio diverge. A recuperação lê uma página da base, separada do conjunto de decisão. Os bytes só servem para comparar pixels após conferir o SHA-256.

```bash
bash start recuperar bash recuperar.sh
```

Na pasta da auditoria use node rgba.mjs /tmp/gude-rdt/visual/e/rgba para compactar sem perda e verificar os canais. O comando node variantes.mjs reconstrói e verifica os arquivos do acervo e gera dados/variantes.tsv. A coluna i começa na abertura em zero. A coluna base soma todas as tomadas daquele quadro no perfil e controle300 conta somente as adicionais. Pesquisado indica o hash que motivou o lote. As duas últimas colunas medem diferenças contra a primeira tomada da base, quando ambos os arquivos de pixels estão disponíveis.

A coleta arquivada selecionou para rgba.mjs somente os RGBA de índices com mais de um hash entre as duas versões. A pasta completa de uma nova coleta pode conter também imagens de índices estáveis da recuperação. A recuperação forneceu o SHA-256 7c31f999fc3bbebfba56ab484ebda49378233ddcb1b74c6b482416adf81808e8, já registrado na primeira base do quadro 3.
