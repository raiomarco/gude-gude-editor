# Tempos da v3.0

Regra definida antes da coleta. Para cada pista e operação, cinco blocos válidos
A/B/B/A ou mais. A é a v3.0 pura e B é uma única branch do fork. Nas comparações
adicionais a base aparece pelo nome. Um bloco por vez. Registrar load1 em cada
tomada e descartar o bloco inteiro se passar de 12, inclusive no fim.
Em cada bloco comparar as médias do par B e do par A. Usar a mediana das
variações percentuais dos blocos. O ruído A/A é a mediana de
100 × |A2 − A1| / média(A1,A2). Dentro dessa faixa, inclusive nas pontas,
escrever «sem diferença visível». Fora dela relatar também as pioras.
Para tempo zero usar diferenças em ms e o mesmo critério em ms.
As colunas antes e depois são medianas das médias por bloco. Não dividir
as colunas para reconstruir a mediana das variações. Contagens e bytes
determinísticos vão em separado. São medidas locais de dimensionamento.

## Reprodução

Na raiz desta pasta, em Linux com Git, tar, OpenSSL, Node 26 e Chromium
headless shell com playwright-core. Os dois caminhos do navegador podem
ser informados por CHROMIUM e PLAYWRIGHT_CORE. No surge, rode uma série de cada vez.

```sh
bash gude-rodar.sh gude-preparar.mjs
bash gude-rodar.sh gude-fisica.mjs
bash gude-rodar.sh gude-editor.mjs
bash gude-rodar.sh gude-chromium.mjs preload
bash gude-rodar.sh gude-chromium.mjs
bash gude-rodar.sh gude-chromium.mjs worker-longo
bash gude-rodar.sh gude-chromium.mjs quadros
bash gude-rodar.sh gude-chromium.mjs teclas30
bash gude-rodar.sh gude-prova.mjs
bash gude-rodar.sh gude-chromium.mjs imagens
node gude-resumo.mjs
node gude-verificar.mjs
```

Os coletores retomam de onde pararam. Para repetir do zero, use uma cópia
sem a pasta dados. Pode passar os nomes dos PRs depois do roteiro.
Versões fixas em versoes.json. A preparação extrai cópias locais, as pistas
de estresse e o DOM simulado da P181 e o recorte da Maratona da I184.
O arquivo de cada PR em dados guarda um bloco por linha, inclusive os
descartes. A ordem das tomadas na linha é a da execução. Tempos em ms.
O resumo imprime PR, base, pista, campo, A, B, variação, ruído, sinal
(asterisco fora do ruído) e número de blocos válidos. Há também campos
de controle como tamanho do código, quantidades, bytes e encaixes.
Só interpretar como custo o campo que mede a operação de interesse.

Veja [o método](metodo.md) para os limites de cada tempo, as repetições
e as provas separadas de física e imagem.
