# Caderno de ideias — GUDE GUDE (fork do raiomarco)

Rascunho vivo. Nada aqui é decisão; cada ideia diz de onde veio e em que pé está.

## Base técnica (fato medido em 02/12/2026)
- O formato do código da pista é público em `codigo.js`: lista de blocos + parâmetros (faixa e passo por parâmetro), empacotados em bits, base64url, 3 letras de conferência no fim. `codificar`/`lerPista` dão ida e volta.
- O motor (`fisica.js`) roda sem tela em Node (ver `bancada/bench.mjs`), então dá pra simular uma pista sem abrir o editor.

## Ideias

### 1. Gerador de pistas de estresse (PRIORIDADE — serve à otimização)
Origem: Claude chat, 02/12. Marco: "pra oq a gnt ta fzd, a de performance é especialmente util".
Gerar pistas válidas no pior caso (200 blocos, parâmetros no máximo, muitas peças caras: roletas, funis 3D, caixas, salões com pinos) e usar como cenário de estresse na bancada, junto das 4 oficiais.
Estado: feito em `exp/pistas-estresse`, `71c616d1f37d`.

### 2. MCP do GUDE GUDE (IA monta pista testando)
Ferramentas: listar blocos e parâmetros, montar pista (com os erros do `montarPista`), prévia em imagem (`desenharPistaPequena`), simular corrida sem tela (chegaram, tempo, quedas, onde trava) e gerar o código. A IA itera até a pista ficar boa antes de entregar.
Estado: rascunho.

### 3. Curadoria das pistas enviadas no formulário
Decodificar cada código enviado, simular sem tela e medir quantas chegam, tempo, quedas e pontos de travamento. Separar boas, quebradas e as que sempre travam antes de abrir na live. É o "tem mapa bom e mapa ruim" do comentário do Marco na live.
Obs.: as respostas do formulário são do Felps; a ferramenta seria pra ele rodar.
Estado: rascunho.

### 4. Gerador procedural por semente
Pista aleatória com regras pra garantir que dá pra terminar (começo, final, encaixes, largura mínima).
Estado: rascunho.

### 5. A nossa pista na live
Marco (02/12): "qm sabe numa proxima live a gnt faz uma pista super daora e coloca la e qm sabe cai a nossa pista la ne? =D".
Usar as ferramentas acima pra desenhar e testar uma pista caprichada e mandar pelo formulário oficial, como qualquer pessoa do chat.
Estado: pra uma próxima live.
