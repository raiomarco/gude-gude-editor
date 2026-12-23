// Casos da prova de imagem. camera: "longe" = a pista toda (como abre); "perto" = segue uma bolinha.
// evento: queda = derruba o bloco debaixo da bolinha no quadro 20 (a página não tem esse botão: chama a física direto); recomecar = clica em Recomeçar no quadro 20.
const c = (pista, modo, largada, camera, evento) => ({ pista, modo, largada, camera, evento });
export const CASOS = {
  "tc-2d-inicio": c("tudo-caro", "2d", "inicio", "perto"), "tc-3d-inicio": c("tudo-caro", "3d", "inicio", "perto"), "tc-3d-inicio-longe": c("tudo-caro", "3d", "inicio", "longe"),
  "tc-3d-checkpoint": c("tudo-caro", "3d", "checkpoint", "perto"), "tc-2d-checkpoint-recomecar": c("tudo-caro", "2d", "checkpoint", "perto", "recomecar"),
  "tc-2d-queda": c("tudo-caro", "2d", "inicio", "perto", "queda"), "tc-3d-queda": c("tudo-caro", "3d", "inicio", "perto", "queda"),
  "longa-2d-checkpoint": c("longa", "2d", "checkpoint", "perto"), "longa-3d-checkpoint-queda": c("longa", "3d", "checkpoint", "perto", "queda"),
  "maratona-2d-inicio-longe": c("cima4", "2d", "inicio", "longe"), "maratona-3d-recomecar": c("cima4", "3d", "inicio", "perto", "recomecar"),
  "canhoes-2d": c("canhoes-198", "2d", "inicio", "perto"), "canhoes-3d": c("canhoes-198", "3d", "inicio", "perto"),
};
