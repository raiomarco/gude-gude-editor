# R8c em andamento

Em 16/12, versão do Felps d0b95ec, produto 61be2f5, comparação 24c97a7. Branches do fork conferidas no remoto. Não trocar a origem do Pages. Até a conferência final, não publicar.

O produto contém os caminhos rápidos de 5299be8 e os ajustes dos portes revisados para a v2.97. A física da batalha reproduz o vetor compartilhado da versão publicada. A partida com controlador migra para a página. A próxima abertura volta ao Worker quando não houve falha. A sonda da bancada instala o controlador dentro do Worker para medir o passo. Na sonda de turbo, clonar a pista uma vez antes de criar o controlador e o mundo mantém a identidade da peça na cópia local.

A física passou nos 57 casos e nos dois diagnósticos por motor. Os arquivos usados pela física são idênticos entre 2764649 e 61be2f5. O segundo acrescentou a invalidação de caches gráficos na restauração de contexto. Os dois diretórios da comparação passaram pelo diff integral depois da aplicação dos ganchos. As provas de imagem em três páginas concorrentes usam d0b95ec puro nas duas cópias de controle, inclusive com Worker na otimizada.

Para retomar em outro diretório, execute na raiz de aud/r8c, com as revisões históricas do fork disponíveis. Cada lançamento espera liberação de carga e entrega a série ao systemd do usuário.

```bash
t=$(mktemp -d /tmp/gude-r8c.XXXXXXXX)
bash bancada/r8c/roteiros/montar.sh "$t"
cd "$t"
bash r/lancar.sh "$t" fisica python3 -I "$t/r/fisica-paralela.py" "$t/ensaio"
bash r/lancar.sh "$t" reinicios bash "$t/r/reinicios.sh" "$t/ensaio"
bash r/lancar.sh "$t" dirigida bash "$t/r/dirigida.sh" "$t/visual"
bash r/conferir-pages.sh "$t"
bash r/lancar.sh "$t" pages bash "$t/r/pages.sh" "$t"
bash r/lancar.sh "$t" extras bash "$t/r/executar-extras.sh" "$t"
bash r/lancar.sh "$t" matriz bash "$t/visual/r/serie.sh" "$t/visual"
```

A matriz usa os roteiros de 4b6a906 com as adaptações de roteiros/visual.py. A linha de progresso fica em visual/e/etapas.tsv. Cada perfil reabre a partir dos casos já conferidos em seu JSONL. Conferir se há divergências antes de retomar. Só contam provas completas, com hashes e câmera no mesmo perfil.

Às 13h18, concluídos 2.760 Recomeçar e 869.400 passos por Object.is em 23 pistas, com a primeira corrida de cada grupo. Cinco cenários de recuperação passaram, inclusive 930 impulsos e retorno ao Worker na corrida seguinte. Passou a troca de pistas no editor. Os testes da página, os checkpoints, o arrasto e as 48 séries visuais ainda precisam de conferência final.

Às 13h52, a comparação local passou em Simples, 3D e Ao vivo nos dois motores. Passaram 512 quadros de arrasto e 1.856 de checkpoints. Na RTX, Circuito Espacial DPR 2 a 2 ms, os hashes da candidata nos quadros 16 e 31 apareceram em 95/302 e 246/302 tomadas sem Worker, 95/302 e 250/302 com Worker. A base pura usou sempre o motor da página. O piloto de corte no navegador mostrou que a sonda da F111 pedia o corte antes da primeira previsão assíncrona da integrada. A sonda agora espera a mensagem do primeiro passo previsto para então exigir a volta ao marco. Sem mudança no produto.

Às 14h26 de Brasília, três séries fecharam. Na quarta, RTX DPR 1, 2 ms e Worker, a Maratona 3D com 1.000 bolinhas deu um pixel diferente em (814, 180) no índice 42 da F52. O SHA-256 da otimizada começa por 56dc5cd5. Os dois controles iniciais e os 300 seguintes repetiram e9d2949d. A câmera efetiva e o estado coincidiram. **Não publicar enquanto faltar o hash da otimizada na base.** A série da matriz registrou o negativo em r5-rtx-1-2-w1.jsonl e parou. Os dois RGBA estão em dados/imagens/rgba. O controle sincronizado em trios, com 0, 35 e 200 ms entre pinturas, começou na unidade gude-r8c-sondar em /tmp/gude-r8c. Após ele, a fila retoma os demais casos com gude-r8c-matriz. O negativo continua valendo na retomada.

Para reproduzir os controles após a primeira pausa, rode `bash r/fila.sh "$t" sondar matriz`. Para conferir o conjunto no fim, use `bash r/arquivar.sh "$t" --final`. A conferência recusa um hash ausente mesmo que o caso seja pulado pela retomada. Em dados/imagens, as linhas da matriz parcial são as tomadas já concluídas no instante do arquivamento. A frequência registra cada perfil separadamente, com índice de quadro a partir de zero.

Às 14h51, 0/392 na Maratona. Os 90 controles adicionais em trios sincronizados, com intervalos reais de 0, 35 e 200 ms, reproduziram e9d2949d. A base variou nos índices 39 e 41. O índice 42 continua exclusivo da candidata. A retomada completou a primeira combinação com Worker incluindo as provas de seis cortes e F73. A unidade gude-r8c-matriz está em r5-rtx-1-9-w0, repetindo ciclo/9/longa. Os três hashes dos índices 4 a 6 já apareceram na base. Outra hipótese para o índice 42 é variar a espera antes da pintura, só pela bancada, após o retorno da câmera aberta no índice 39. Nunca aproveitar uma variante de outro índice.

Às 15h25, oito séries completas e a F73 RTX DPR 1 a 9 ms sem Worker em execução na mesma unidade. Em ciclo/9/longa, os hashes da otimizada nos índices 4 a 6 apareceram 186/302 vezes cada. Na F52 do Circuito Espacial, índice 12, foram 101/302. O único hash ainda exclusivo é o do índice 42 da Maratona descrito acima.

Depois que a unidade da matriz encerrar, se ainda faltar o índice 42, rodar uma única vez em /tmp/gude-r8c o comando `bash r/fila.sh "$PWD" cadencia`. São 300 tomadas de d0b95ec, com espera real de 0 a 40 ms antes dos índices 39 a 42, câmera aberta, relógio de simulação e custo interno idênticos. O destino usa criação exclusiva para preservar as tentativas. A série não foi iniciada neste ponto. Se houver interrupção da matriz, verificar a última linha de visual/e/etapas.tsv e o JSONL correspondente antes de `bash r/fila.sh "$PWD" matriz`.

Às 16h17 de Brasília, a RTX em DPR 1 concluiu as 12 séries. F73 passou em 80 aberturas e 6.600 quadros. Os seis cortes passaram em 12 aberturas e 1.116 quadros. Na R5 foram 2.575/2.576, com o índice 42 da Maratona em 0/392. No ciclo da pista Longa, 9 ms com Worker, cada variante da candidata nos índices 4 a 6 ocorreu em 166/302 controles. A mesma unidade prossegue em SwiftShader DPR 1. O bloco de cadência ainda aguarda a liberação da carga.

Às 16h32, 15 séries executadas até o fim e duas divergências em investigação. Em r5-software-1-2-w1, índice 6 de dom/759/2 (Recomeçar), a base produziu 428e790f 302/302 e a otimizada c392ae27. Só difere o pixel (403, 64), sob o relógio. A F111 obteve essa variante com uma base com Worker. Essa base não é a v2.97 pura e não entra na contagem desta entrega. A unidade gude-r8c-matriz encerrou em 16h30. A unidade gude-r8c-cadencia começou em 16h30min57 e já grava as tomadas de Maratona em visual/e/controles. Aguardar o fim antes de rodar `bash r/fila.sh "$PWD" janela matriz`. A etapa janela testa 300 bases puras em trios com esperas de tempo real na fita de Recomeçar, sem alterar o código servido. Conferir o JSONL e a carga antes de qualquer retomada.
