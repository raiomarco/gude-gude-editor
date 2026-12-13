# Corpos atualizados dos PRs abertos para a v2.95

Textos prontos para colar no corpo dos 9 PRs atualizados sobre a v2.95 (`b340a53`). Títulos atuais mantidos.

---

## PR 4

**Título atual:** Reaproveita os encaixes ao gerar o código

```markdown
Ao ordenar as peças para gerar o código, cada bloco guarda o primeiro encaixe com a sequência que já foi escrita, em vez de testar de novo contra todas as peças já colocadas a cada volta. A ordem das peças, a prioridade das pontas e a escolha do formato continuam iguais.

**Ganho na v2.95.** No navegador, gerar o código caiu de 331 para 40 ms (e em Node, com 200 peças, de 826 para 78 ms). Pistas com Ligação ganham menos, porque os modos com ligação do formato 9 ainda usam o laço antigo.

**Prova.** Códigos e leituras idênticos byte a byte à v2.95, inclusive no formato 9. A física bateu nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), incluindo largada de checkpoint, e os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Reversão.** `git revert f96512a`.
```

---

## PR 7

**Título atual:** Reutiliza os vetores de leitura do Rapier

```markdown
Durante o passo da física, reutiliza um único objeto JavaScript para ler posição e velocidade e lê o ângulo direto do retorno do Rapier, evitando alocar objetos novos a cada bolinha. O Wasm embutido continua sendo o mesmo.

**Ganho na v2.95.** No navegador, +11% de FPS com placa de vídeo e −6% no tempo por passo sem placa de vídeo; em Node, −25% por passo na Maratona.

**Prova.** A física bateu com a v2.95 nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), incluindo largada de checkpoint. Os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Reversão.** `git revert 59a36b3`.
```

---

## PR 8

**Título atual:** Monta a grade fina só onde há pista

```markdown
Agrupa as células de 15 px em blocos de 8 × 8 só onde existe piso ou zona e reaproveita os cruzamentos de cada linha com o contorno, sem preencher o espaço vazio da caixa da pista. Perto da borda continua valendo a consulta exata, e uma queda recalcula apenas as células afetadas.

**Ganho na v2.95.** No navegador, largar de checkpoint caiu de 3.009 para 204 ms (3,0 s → 0,2 s) na Maratona e de 3.089 para 258 ms na Tudo Caro, e a memória da grade caiu de 41,2 para 7,6 MiB. Em pistas diagonais (em Node), a montagem da grade caiu de 26–33 s e 2,7–3,4 GiB para 0,4–0,8 s e 7–21 MiB.

**Prova.** A física bateu com a v2.95 nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), além de largada de checkpoint com 300 passos iguais e quedas (também combinado com o PR 9). Os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Reversão.** `git revert 782cf6a`.
```

---

## PR 9

**Título atual:** Reutiliza o preparo quando a mesma pista recomeça

```markdown
Enquanto a pista montada não muda, guarda as grades e medidas de largada e colisores para reutilizar ao recomeçar ou trocar de checkpoint sem refazer o preparo. Cada simulação continua criando os próprios corpos na ordem original do Rapier, e a primeira queda de bloco copia as grades só daquela corrida.

**Ganho na v2.95.** No navegador, largar de checkpoint caiu de 2.684 para 35 ms (2,7 s → 35 ms) na Maratona e de 2.610 para 46 ms na Tudo Caro.

**Prova.** A física bateu com a v2.95 nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), com largada de checkpoint (300 passos iguais), quedas e mundos simultâneos (também combinado com o PR 8). Os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Reversão.** `git revert 4c1f82d`.
```

---

## PR 11

**Título atual:** Indexa encaixes e cruzamentos na montagem

```markdown
Usa uma grade para achar pontas próximas e descartar caixas distantes antes de conferir cruzamentos ao montar a pista, reaproveitando vetores nas verificações de encontro. A ordem dos encaixes e dos avisos continua igual.

**Ganho na v2.95.** No navegador, montar e abrir uma pista de 200 peças no editor ficou 62% mais rápido.

**Prova.** Montagens, códigos e leituras iguais aos da v2.95. A física bateu nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), incluindo largada de checkpoint, e os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Reversão.** `git revert f350038`.
```

---

## PR 13

**Título atual:** Reutiliza caminhos e imagens no desenho

```markdown
Reaproveita as texturas geradas para o chão, o tema e o cenário entre pistas e aberturas do Testar, guarda até dois atlas de bolinhas por nível de zoom para reusar ao voltar ao zoom anterior, e coloca em cache as miniaturas de pistas grandes (a partir de 1.000 segmentos) nos cartões e na escolha de temas.

**Ganho na v2.95.** No navegador, redesenhar uma miniatura já em cache caiu de 14,1 para 1,0 ms com placa de vídeo e de 45,5 para 0,6 ms sem placa de vídeo; o preparo do 3D com placa de vídeo caiu de 30,9 para 24,5 ms.

**Prova.** Os quadros e miniaturas ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2 (com cache frio e quente, temas diferentes e vários níveis de zoom). A física não muda e bateu nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), incluindo largada de checkpoint.

**Reversão.** `git revert ff749e5`.
```

---

## PR 14

**Título atual:** Reaproveita a montagem ao abrir, gerar e testar uma pista

```markdown
O editor guarda a montagem completa enquanto nome, tema, versão e blocos não mudam, reaproveitando a montagem já feita ao abrir um código e passando-a pronta ao Testar sem remontar a pista. Os avisos próprios do editor continuam sendo recalculados.

**Ganho na v2.95.** No navegador, abrir uma pista ficou 54% mais rápido e o tempo de montagem ao entrar no Testar caiu 94%.

**Prova.** Códigos, montagens e avisos iguais aos da v2.95. A física bateu nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), incluindo largada de checkpoint, e os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Conflitos.** Conflita com o PR 16 em `editor.js` e `externo.js`.

**Reversão.** `git revert 205daab`.
```

---

## PR 16

**Título atual:** Recupera o Testar quando o canvas ou o 3D falha

```markdown
Antes de iniciar o Testar, verifica se há WebAssembly e se o Canvas 2D está ativo; se o 3D falhar, volta automaticamente para o 2D com aviso. Se clicar em Recomeçar enquanto a física ainda carrega, cancela a abertura antiga e monta só a última corrida, mantendo o enquadramento inicial do checkpoint, retomando o desenho quando o contexto do canvas se recupera e sem duplicar o ciclo do editor quando o teste é recusado.

**Resultado na v2.95.** É uma correção de robustez (sem foco em FPS): nos testes na v2.95, Recomeçar durante o carregamento da física cria 1 mundo em vez de 2 mantendo a câmera do checkpoint igual à v2.95; sem WebAssembly, mantém 1 ciclo do editor em vez de acumular 4 callbacks; após perder e recuperar o contexto do canvas, volta a desenhar normalmente (0 → 1 desenho) e mostra o segundo aviso se o canvas continuar indisponível.

**Prova.** 14 cenários de diagnóstico conferidos (erros, falha no 3D com queda para 2D, perda e recuperação de contexto, sem WebAssembly, Recomeçar durante a carga e retorno ao editor). A física bateu nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), os checkpoints ficaram com imagem e câmera iguais à v2.95, e os quadros bateram com a v2.95 com e sem placa de vídeo, em DPR 1 e 2.

**Conflitos.** Conflita com o PR 14 em `editor.js` e `externo.js` e com o PR 17 em `externo.js`.

**Reversão.** `git revert dda352a`.
```

---

## PR 17

**Título atual:** Move a física do Testar para um Worker opcional

```markdown
Com `?worker=1` na URL, a física do Testar roda num Web Worker — adiantando até oito passos enquanto o desenho usa o passo exato pedido pelo relógio — e manda à página posições, eventos e o estado do piso, quedas, roletas, caixas, bumpers, botões e portas. Se o Worker falhar ou demorar demais para responder, o Testar avisa e volta para a thread principal; sem `?worker=1`, o Testar continua igual ao da v2.95.

**Ganho na v2.95.** Na Maratona com 1.000 bolinhas e CPU 4× mais lenta, foi de 33,5 para 60,0 FPS com placa de vídeo e de 17,8 para 38,1 FPS sem placa de vídeo.

**Prova.** A física bateu com a v2.95 nos 44 casos de teste e nos 6 novos da v2.95 (bumper espelho, portal em S, parede em pedaços e CCD), com e sem Worker, incluindo largada de checkpoint, quedas de blocos e reinício. Os quadros ficaram iguais aos da v2.95 com e sem placa de vídeo, em DPR 1 e 2, com o Worker ligado e desligado, e a volta para a thread principal foi conferida em falhas induzidas.

**Conflitos.** Conflita com o PR 16 em `externo.js`.

**Reversão.** Remover `worker=1` da URL ou usar `git revert 6ff4580`.
```
