// Casos da prova de imagem (I182): 2D e 3D; Início e checkpoint; Maratona (cima4), cima1 e Tudo Caro;
// corrida normal, queda de blocos e Recomeçar no meio.
const c = (pista, modo, largada, camera, evento = null) => ({ pista, modo, largada, camera, evento });

export const CASOS = {
  // Tudo Caro
  "tc-2d-inicio": c("tudo-caro", "2d", "inicio", "perto"),
  "tc-3d-inicio": c("tudo-caro", "3d", "inicio", "perto"),
  "tc-3d-checkpoint": c("tudo-caro", "3d", "checkpoint", "perto"),
  "tc-2d-checkpoint-recomecar": c("tudo-caro", "2d", "checkpoint", "perto", "recomecar"),
  "tc-3d-queda": c("tudo-caro", "3d", "inicio", "perto", "queda"),

  // Maratona (cima4)
  "cima4-2d-inicio": c("cima4", "2d", "inicio", "perto"),
  "cima4-3d-checkpoint": c("cima4", "3d", "checkpoint", "perto"),
  "cima4-2d-checkpoint-queda": c("cima4", "2d", "checkpoint", "perto", "queda"),
  "cima4-3d-recomecar": c("cima4", "3d", "inicio", "perto", "recomecar"),

  // cima1
  "cima1-2d-inicio-queda": c("cima1", "2d", "inicio", "perto", "queda"),
  "cima1-3d-checkpoint": c("cima1", "3d", "checkpoint", "perto"),
  "cima1-2d-recomecar": c("cima1", "2d", "inicio", "perto", "recomecar"),
};
