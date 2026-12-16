# Primeira revisão, reprovada

A revisão 61be2f5 gerou a comparação 24c97a7. A [matriz parcial](imagens/etapas.tsv) parou na 16ª série, após 15 completas e um caso de janela. Há dois hashes exclusivos nos [resultados por perfil](imagens/frequencias.tsv). Não contar os dados desta revisão na nova matriz.

- Na RTX em DPR 1, 2 ms com Worker, índice 42 da Maratona de 1.000 bolinhas em 3D, a candidata deu 56dc5cd5. A base deu e9d2949d em 692/692 tomadas. Os 390 controles adicionais incluíram trios sincronizados e esperas antes da pintura. A única diferença ocorreu em (814, 180), com RGB (102, 125, 157) na base e (90, 113, 147) na candidata. No desenho corrigido, o Worker segue o porte 17 da v2.97, com limpeza do canvas no passo zero. A investigação não isolou a causa daquele pixel da RTX.
- Em SwiftShader DPR 1, 2 ms com Worker, Recomeçar a 759 px, índice 6, a candidata deu c392ae27. A base deu 428e790f em 602/602 tomadas, inclusive as 300 extras com esperas de tempo real na composição. A diferença foi em (403, 64), com RGB (36, 45, 62) na base e (37, 45, 63) na candidata.

## Sonda de Recomeçar

Na [sonda separada](imagens/isolar-janela.jsonl.gz), as 150 cópias de controle de d0b95ec deram 428e790f. O [roteiro](../roteiros/isolar-janela.py) serviu 15 tomadas de cada variante. A candidata intacta diferiu em 14/15, sem a limpeza em software em 13/15 e sem o aviso em 10/15. Ao evitar desabilitar e reabilitar o botão Largar no reinício, a divergência caiu para 0/15, com ou sem o aviso. A correção preserva o aviso de carregamento.

Para conferir essa matriz, execute na raiz desta auditoria `python3 -I bancada/r8c/roteiros/placar.py bancada/r8c/primeira/imagens --primeira`. A saída esperada inclui as duas reprovações e encerra com código 1. A montagem de ae76375 usa a primeira revisão.
