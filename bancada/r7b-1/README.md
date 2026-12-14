# R7b-1 · Física do GUDE GUDE na v2.96

**Parcial de 14/12. A física fechou nas cinco árvores. Imagem e medições ainda em curso.** Os três commits partem diretamente de `d4de0347300e3155a73b84eea5722d63e35443f7`. Nenhum head de PR mudou nesta etapa.

| PR e branch no fork | Commit | Diff contra o autor | Conferidor | Checkpoints |
| --- | --- | --- | --- | --- |
| 8 · [v296/grade-fina](https://github.com/raiomarco/gude-gude-editor/commit/54fe1ca36c57408dbea8c01d2092f3149ebd4efb) | 54fe1ca | fisica.js +157 −37 | 56/56 | 6/6 |
| 9 · [v296/preparar-pista](https://github.com/raiomarco/gude-gude-editor/commit/4071e326f133a638f0b149bafcc6837bc2766a3f) | 4071e32 | fisica.js +151 −64 | 56/56 | 6/6 |
| 7 · [v296/leituras-rapier](https://github.com/raiomarco/gude-gude-editor/commit/5cd688963aefa701cd444eeeb128a28b42dcfe76) | 5cd6889 | fisica.js +36 −25 e Rapier +29 | 56/56 | 6/6 |
| 8+9 | árvore 51dc287 | +308 −101 | 56/56 | 6/6 |
| 8+9+7 | árvore 21795e3 | +373 −126 | 56/56 | 6/6 |

[Autoria, data e mensagem](evidencias/confirmar.txt) preservadas dos commits funcionais. Nos PRs 8 e 9, os heads `4dd5ddb` e `e156035` eram limpezas de comentários. Incorporei essas edições ao portar `782cf6a` e `4c1f82d`. O PR 7 parte de `59a36b3`. [Merge-tree e diff --stat](evidencias/mesclas.txt) sem conflitos contra a base, nos três pares, na combinação dos três e com o transporte de teste.

## O que foi verificado

- **Grade fina.** A cobertura esparsa vem das zonas e dos pisos. O raio do colisor continua sendo o da v2.96 multiplicado pela escala. A sonda da arena dobra o raio para 21 px e confirma a queda das duas bolas após tirar o piso. A prova de queda verifica as células e as quatro grades a cada corte.
- **Preparo.** O mundo nasce com batalha nula. A caixa mantém os campos originais, inclusive fixa, e a restituição usa `c.quique ?? 0.2`. O teste cobre 0, 0,9 e o padrão 0,2. A escala é lida ao criar as bolas. Três mundos na mesma pista conservaram raios de 10,5 / 21 / 21 px e turbos 7 / 6 / 6 após o corte no primeiro. Os oito controles de isolamento por árvore verificam grades do mundo simultâneo e do próximo mundo aberto.
- **Leituras.** A batalha recebe `b.corpo.linvel()` após o CCD. O vetor reutilizado fica nas contas internas. Na mudança da v2.96, o outro callback, `depois()`, não recebe argumentos e `turboEmbaixo` devolve a peça da pista. Nenhum outro consumidor novo retém o vetor no código publicado. A [contraprova](evidencias/negativo.log) recolocou a leitura compartilhada numa cópia do porte e reproduziu (3,98009944, −0,03316750) em vez de (18, 0).
- **Conferidor.** As [sete referências](https://github.com/raiomarco/gude-gude-editor/blob/992da964ec51a2a86dd04f389920a29acabe0d75/bancada/v296.md) cobrem 8 casos oficiais, 9 extras, 10 de estresse, 16 quedas, botão e porta, 6 sondas v2.95 e 6 da arena. São 280 comparações em cinco árvores. [Checkpoints](roteiros/checkpoint.mjs) comparam por Object.is o estado inicial e mais 300 passos de 30 bolinhas em três bandeiras da Maratona e três da Tudo Caro. Cada árvore usa o seu próprio bundle.
- **Limite da arena.** O autor não publicou arena.js em d4de034. Os [controles extras](evidencias/mundos.jsonl) instalam um controlador determinístico localmente e num Worker de Node. Em cada combinação de salto e CCD, os 120 vetores mantiveram valores e identidades distintas por 60 passos. O caminho com o bundle original também passou. Isso não demonstra a interface, os alvos e a vida dos jogadores, nem uma batalha no Worker do Testar.

[Reprodução e método](REPRODUZIR.md) · [Registros](evidencias)
