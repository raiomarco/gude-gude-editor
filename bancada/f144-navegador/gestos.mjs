// Os gestos de cada peça na prova de imagem, na ordem. alvos.mjs repete a mesma ordem em Node.
// A Z deixa as paredes vizinhas com o lado de antes. Ao desfazer logo em seguida, o de antes volta a ser o certo e o erro some sozinho. Por isso
// o erro fica desligado no «refazer» (window.vizinhasCertas) e ligado de novo no «desfazer de novo»: aí o lado de antes é o da edição, errado.
export const GESTOS = [
  { nome: "soltar", arrastar: true, depois: ["desfazer", "refazer", "desfazer de novo"] },
  { nome: "soltar grupo", arrastar: true, grupo: true, depois: ["desfazer", "refazer", "desfazer de novo"] },
  { nome: "girar", tecla: "e", depois: ["desfazer", "refazer", "desfazer de novo"] },
  { nome: "apagar", tecla: "Delete", depois: ["desfazer"] },
];
// o que a Z tem de acusar em cada peça
export const ACUSAR = ["soltar", "girar", "desfazer de novo soltar", "desfazer de novo girar"];