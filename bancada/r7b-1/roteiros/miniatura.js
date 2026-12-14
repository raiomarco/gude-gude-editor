    for (const tema of ["classico","vulcanico","neon"]) {
      const p = { ...montada, tema };
      const { x1, x2 } = p.caixa;
      const outra = { ...p, caixa: { ...p.caixa, x2: x2 + (x2 - x1) * 0.35 } };
      const fotos = [];
      for (const pista of [p,p,outra,outra,p]) {
        pintar(pista, def);
        fotos.push(await window.r5Hash(canvas));
      }
      if (fotos[0] === fotos[2] || fotos[0] !== fotos[1] || fotos[2] !== fotos[3] || fotos[0] !== fotos[4])
        throw Error("Caixa ou hit incorreto");
      provas.push({ tema, fotos });
    }
