# F98b · Método e reprodução

Usei os objetos Git de 5299be8 e 39f4f3b pelo servidor local da F73. Os worktrees de leitura dessas duas revisões permaneceram limpos. A única branch de escrita foi aud/f98b a partir de 3c626b3. Nenhuma troca no checkout principal ou em publicação.

## Mesma prova e histórico

[historico.tsv](historico.tsv) recompõe os nove hashes de f5d626d e a contagem de controles, incluindo os lotes da F98. Tomada é um contexto novo com a janela CSS e o DPR do caso. Quadro 0 é a abertura em Simples. A partir de 1, a fita usa 3D com 1.000 bolinhas, semente 123456789, relógio do produto fixo, mesmo custo dos ladrilhos e a mesma sequência de instantes da F73. O caso inclui o modo queda, mesmo antes do primeiro corte. Nenhuma frequência de outro modo aprova um hash.

A referência da F98 contém os estados de 5299be8 para cada quadro 3D. O roteiro original exigiu igualdade dos estados da candidata antes de emitir a tomada. A F98b usa comparação profunda desses registros, retirando apenas o campo RGBA. Inclui câmera efetiva, fase, passo, fração, assinatura, SHA-256 de poses, contagens e placar. Confere os cortes do prefixo e, na abertura, a câmera registrada nos lotes originais, o argumento efetivo de desenharSimples e o tamanho físico. A abertura precede a simulação. Uma tomada limitada à abertura com a opção de Worker verifica a URL e o desenho antes da física. Na corrida o roteiro também exige o motor efetivo e a contagem de Workers.

Cada série confere Chromium em janela Xvfb, 4 GiB no escopo de navegador, Canvas 2D e raster acelerados e ANGLE NVIDIA Vulkan. O registro de ambiente identifica revisões, renderer e versões. O launcher usa CPUs 4–11, Node na 28. As unidades reservam a carga do GUDE sob flock, aguardam load1 até 60, liberam no EXIT e gravam uma linha por tomada. A carga paralela é um processo na CPU 6 ocupado por 25 ms e em espera por 75 ms por ciclo. A espera da página usa o relógio nativo, sem avançar o da fita.

## Séries

| Série | Contextos simultâneos | Por caso | O que varia |
| --- | ---: | --- | --- |
| piloto | 3 | 3 base e 3 candidata | Um caso por navegador. 0, 0,1 e 35,4 ms. |
| busca | 3 | 12 base e 12 candidata | Seis casos intercalados no mesmo navegador, com inversão da ordem das revisões. |
| base1 | 4 | 150 base | Mesmos seis casos intercalados, com mais um contexto. |
| base2 | 3 | 150 base | Outra ordem. Em Tudo Caro DPR 2, 9 ms, um contexto normal a cada seis e um de queda a cada doze seguem até o fim. |
| inversao | 3 | 30 base nos quatro casos grandes | Início pelo caso normal em DPR 2, corrida inteira nas tomadas ímpares desse caso. |
| dupla | 2 | 8 normais e 30 com queda | Tudo Caro sem Worker, 9 ms, DPR 2, um contexto longo normal e outro até o quadro 2 com queda. |
| encaixe | 3 | 24 para 64c88674 e 12 para cada caso exceto dfd4c640 | Mesmo entrelaçamento das ocorrências cruzadas da base2, agora com dois contextos de queda. Esperas de 0,1 / 0 / 0,1 ms. |
| vizinhos | 3 | 8 para cada um dos dois casos restantes | Intercala Tudo Caro normal DPR 2 e queda DPR 1 com Worker, e Maratona normal DPR 2 sem Worker. Esses três vizinhos não contam para aprovar os alvos. |

De busca a dupla, a sequência nominal em ms é 0 / 0,1 / 35,4 / 0,2 / 1 / 0,1 / 35,4 / 0 / 0,1 / 2. Como a F73 não executa o aquecimento ocioso nem parte de uma bandeira, não há centenas de ms deslocados nesses casos. O zero com carga e as esperas curtas próximas da resolução do relógio cobrem o desvio local. 1, 2 e 35,4 ms são sensibilidades adicionais. A espera incide antes de desenharSimples para aberturas e para o controle de 35,4 ms do precedente R6c-3. Nos demais quadros, incide na entrada das opções de simulação. Os JSONL distinguem valores nominais de tempos medidos em dados.esperaA e dados.esperaO. As esperas mostram compatibilidade com uma variante de tempo e carga. Não isolam o mecanismo do driver.

Cada prefixo vai até o quadro procurado. Em base1 e seguintes registramos ainda o quadro 2 do modo normal da porteira sem Worker. Uma ocorrência do alvo no próprio caso estende a tomada até o fim. A captura usa o OffscreenCanvas da própria leitura, depois do hash. A primeira ocorrência de cada imagem de interesse por lado e série é salva em PNG. A codificação pode atrasar quadros seguintes, sem escrever no canvas do teste. O verificador recalcula SHA-256 sobre o RGBA decodificado. Os PNGs não reconstituem metadados nem a compressão do dia da F98. A prova é do conteúdo RGBA.

## Reprodução no surge

Clone com o histórico da bancada, das auditorias e da candidata, Node 26, Playwright do runtime local, Chromium 1255, Vulkan NVIDIA, systemd de usuário, Python 3, NumPy e Pillow. Trabalhe em cópia de auditoria, com /tmp/gude-f98b-aux livre. Execute a partir desta pasta. Para conferir apenas os resultados arquivados, use os três primeiros comandos e os dois últimos de conferência, sem iniciar as séries.

```bash
bash unidade.sh preparo bash preparar.sh
python3 -I adaptar.py
python3 -I historico.py > historico.tsv
mv dados dados-arquivados
mv imagens imagens-arquivadas
bash unidade.sh piloto bash serie.sh piloto 3 3 v27,candidata 0,0.1,35.4 64c88674 77171536 4412a666 b979c517 5482f003 dfd4c640
bash rodar.sh busca base1 base2 inversao dupla
bash unidade.sh tempo bash tempo.sh
bash encaixe.sh
bash vizinhos.sh
python3 -I imagens.py
python3 -I localizar.py > localizacao.txt
python3 -I conferir.py > conferencia.txt
```

Os hashes e as frequências de uma nova execução dependem do histórico do navegador. [frequencias.tsv](frequencias.tsv) inclui todos os quadros coletados, com denominador variável após o último quadro procurado. A linha de repetição de inicialização do Testar em base1 antecedeu qualquer RGBA e não conta como tomada. Ao sair depois de base2, o laço externo já em execução leu parte de uma edição que acrescentou inversao e acusou fim inesperado de arquivo. As duas unidades de 900 tomadas terminaram com sucesso e emitiram o marcador final. O script final passou em bash -n. A inversão foi iniciada à parte. [Saídas das unidades](dados/unidades.log).
