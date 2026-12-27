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
