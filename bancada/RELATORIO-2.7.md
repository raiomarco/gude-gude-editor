# A otimizada melhora o editor e o PC fraco, com imagem e física iguais nas provas

Em 06/12/2026: [página de comparação](https://raiomarco.github.io/gude-gude-editor/) `ca84af3`, otimizada `316d0cf`, referência do Felps v2.7 `0741412`. Os ganhos dependem da cena e da máquina; igualdade vale para os cenários testados, não é prova de todos os quadros possíveis.

## O que ganhamos

- **Editor, PC fraco** (CPU 4× mais lenta e desenho por software, 200 peças; F51, otimizada `c346370`): arrastar peça 4,3 → 13,0 FPS; gerar código 3.053 → 192 ms; abrir Testar até Largar 2.102 → 711 ms. Na RTX, arrasto 42,2 → 49,4 FPS.
- **Desenho** (F51): fita com poses e relógio iguais mostrou ganho de 8,2% a 9,9% em algumas cenas 3D com queda na RTX e 3,2% a 3,6% em software sem queda; simples ficou dentro do ruído. Física da Maratona ficou dentro do ruído; Grande Prêmio 1.000 teve ganho pareado de 25%, contra A/A de 21,8%, com máquina carregada: resultado com pouca margem.
- **Worker opcional na otimizada** (F55, Maratona 1.000, PC fraco): simples 11,69 → 23,00 FPS (+95,8%); 3D 6,89 → 9,25 FPS (+34,5%). É comparação com Worker desligado na própria otimizada; na RTX ficou dentro do A/A. Na v2.7, o Worker limpo da F52 levou simples 9,6 → 14,1 FPS e 3D 3,1 → 4,8 FPS no PC fraco. F54 identificou a perda aparente de ritmo na RTX como efeito da abertura fria.
- **Próximo ganho de editor, ainda fora da otimizada** (F42): rascunho de conexões visíveis reduziu o tempo de desenho da câmera em 28,4% e do zoom em 23,0% na v2.7, com 500 peças e PC fraco, acima do A/A.

**Como conferimos:** F44 comparou RGBA sem tolerância na RTX e em software, DPR 1 e 2, após controle v2.7 contra ela mesma; F50 fixou o custo interno em 2 e 9 ms para cobrir os dois caminhos dependentes do relógio. F55 comparou 1.056 quadros do Testar e 220 do editor por perfil/DPR e 43 casos de física; na página, 64 quadros do Testar e 446 do editor por estado do Worker e perfil/DPR. F51 comparou assinaturas físicas em 3.600 passos. As medições usam controles A/A e pares; FPS de janela é ruidoso, então o desenho se decide pela fita determinística.

## PRs: situação e recomendação

Consulta de leitura ao GitHub em 06/12. F44: «igual» significa zero diferença nas fitas cobertas em RTX e software, DPR 1 e 2; não garante todos os cenários. A maioria foi testada aplicada à v2.7; PR 6 e PR 15, conflitantes, foram testados na base histórica v2.0.

| PR | Faz | Prova F44 | Recomendação |
|---|---|---|---|
| PR 1 | Liga entradas e saídas automaticamente | Não auditado na F44; é de outra autoria | Sem recomendação sobre o PR alheio |
| PR 3 | Recorta sombra na queda | RTX diverge 34/132 | Fechar: corrigido, ganho dentro do ruído |
| PR 4 | Reaproveita encaixes ao codificar | Igual | Manter |
| PR 5 | Busca portais próximos | Igual | Manter |
| PR 6 | Reaproveita posições nas pás | Igual na base histórica | Fechar: obsoleto e conflita com PR 7 |
| PR 7 | Reutiliza vetores do Rapier | Igual | Manter |
| PR 8 | Grade fina só onde há pista | Igual | Manter |
| PR 9 | Reutiliza preparo da pista | Igual | Manter |
| PR 10 | Reaproveita pontas no arrasto | Igual | Manter |
| PR 11 | Indexa encaixes e cruzamentos | Igual | Manter |
| PR 12 | Reaproveita rampa na queda | RTX diverge 23–63/132 | Fechar: corrigido, ganho dentro do ruído |
| PR 13 | Reutiliza caminhos e imagens | Igual no head `0ec5ed5` | Manter; texto de medição atualizado preparado |
| PR 14 | Reaproveita montagem no editor | Igual | Manter |
| PR 15 | Reduz custo dos ladrilhos na queda | RTX diverge 24/24 na base histórica | Fechar: obsoleto e conflita com v2.7 |
| PR 16 | Recupera Testar após falha de canvas ou 3D | Igual | Manter |
| PR 17 | Física do Testar em Worker opcional | Head aberto diverge 56/96; a correção F52 `b1aacce` ainda diverge num caso de queda na RTX (F73b, 07/12: 288 px no quadro 78 da Tudo Caro) | Atualizar para `5595e94` (v2.9, R5 07/12), após o «push aprovado» desse SHA (force push: passa da base v2.5 para a v2.7); conflita com o PR 16 em `externo.js` |
| Rascunho `pr/editor-conexoes-visiveis` | Ignora marcas de conexão fora da tela | Igual, 0/133 por perfil | Abrir se Marco aprovar: `9183ca2` |
| Rascunho `pr/indice-selecao-editor` | Indexa seleção por ID | Igual, 0/44 por perfil | Abrir se Marco aprovar: `230f10b`; ganho F43 de 10,2% contra A/A 9,6%, margem pequena |

Não abrir `pr/caminhos-simples-queda`: muda 7/40 quadros. Não abrir `pr/canhoes-fora`: muda um quadro de canhão na RTX (F73b, 07/12). Não abrir `pr/editor-cache-arrasto` agora: conflita com PRs 10 e 11 e não foi medido isolado. Os demais protótipos sem ganho acima do ruído ficam na bancada; propostas ao Felps passam pelo Marco.

## O que aprendemos

1. Canvas acelerado e software precisam de prova separada: só software deixou passar três PRs de queda.
2. Fixar relógio e cadência permite comparar os mesmos ramos; com tempo real a própria v2.7 pode divergir dela mesma.
3. Janela e headless têm composição diferente; janela realista ainda tem ruído grande, mesmo no A/A.
4. Fita determinística com poses iguais e controles A/A separa ganho de variação de FPS.
5. No surge, carga concorrente distorce a medição: uma unidade pesada por vez, registrar na fila e não iniciar acima de load1 60.

## Boas ideias que mudam a física ou a imagem

- **Rapier 0.21 deterministic + SIMD (F36b): muda a física.** Com 1.000 bolinhas, tempo por passo sobre a otimizada caiu de 4,63 → 3,26 ms no Circuito e 4,24 → 2,62 ms nos Salões; no Grande Prêmio a vencedora mudou e quedas passaram de 1 para 4. É opção para o Felps decidir, não PR com a regra atual.
- **Desenho em Worker (F57): muda a imagem.** No PC fraco, 3D +221% e simples +196%, mas quadros divergem. F58 recuperou paridade em software, não na RTX (290/384 e 274/384 iguais); o ganho 3D ficou dentro do A/A e o simples em +23,9%.
- **Bolinhas WebGL (spike 6b): muda a imagem.** Maratona 3D, 1.000 bolinhas, DPR 2, pista toda: intervalo p95 83 → 33 ms, mas até 0,097% da tela muda mais de 8 níveis.
- **Pirâmide de zoom (spike 1): muda a imagem durante o gesto.** Pior quadro 158 → 25,5 ms na Maratona DPR 1, mas 5–18% dos pixels diferem; testes posteriores com imagem idêntica e janela não mostraram ganho consistente.

## Decisões do Marco

1. Aprovar o fechamento dos PRs 3, 6, 12 e 15?
2. Aprovar os pushes da v2.9 (07/12): PR 7 `8a11e7d`, PR 9 `a184a0d`, PR 11 `054852b`, PR 13 `5bb16ba`, PR 14 `a92af8c`, PR 16 `e3722c9`, PR 17 `5595e94` (ver `prs/descricoes` `bancada/prs/ATUALIZACAO-v2.9.md`)?
3. Aprovar a atualização do texto de medição do PR 13?
4. Aprovar a abertura do rascunho `pr/editor-conexoes-visiveis` em `9183ca2`?
5. Abrir `pr/indice-selecao-editor` em `230f10b`, mesmo com ganho de margem pequena?
6. Quer levar ao Felps, separadamente, alguma ideia que muda a física ou a imagem?

Fontes locais: `bancada/experimentos.md` na branch `bancada`; `bancada/imagem-gpu/README.md` em `aud/imagem-gpu`; `bancada/oficial-imagem/README.md` em `med/oficial-imagem`; `bancada/worker-v27/README.md` em `aud/worker-v27`; `bancada/worker-otimizado/README.md` em `aud/worker-otimizado`; `bancada/editor-fraco/README.md` em `spike/editor-fraco`; textos em `prs/descricoes`.
