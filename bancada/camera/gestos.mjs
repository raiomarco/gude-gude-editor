export const ROTEIROS = ["pan", "zoom", "pinca", "vai-volta", "toda", "frente"];

export async function executar(pagina, cdp, roteiro, inicial, chamar, compacta, depoisDaPausa) {
  const mouse = pagina.mouse;
  const quadros = [];
  const registrar = async (fase, entrada) => {
    const q = await chamar(pagina, "renderizar", fase, entrada);
    quadros.push(q);
    return q;
  };
  const parar = async (n, fase, seguir = false) => {
    quadros.push(...await chamar(pagina, "repetir", n, fase, seguir));
    await depoisDaPausa?.(fase, quadros.at(-1));
  };
  const arrastar = async (de, ate, n, fase) => {
    await mouse.move(...de);
    await mouse.down();
    await registrar(fase);
    for (let i = 1; i <= n; i++) {
      await mouse.move(...de.map((v, j) => Math.round(v + (ate[j] - v) * i / n)));
      await registrar(fase, "pointermove");
    }
    await mouse.up();
  };
  const aproximar = async (alvo, n, fase, abrir) => {
    await mouse.move(...alvo);
    for (let i = 0; i < n; i++) {
      await mouse.wheel(0, abrir ? 100 : -100);
      await registrar(fase, "wheel");
    }
  };
  let alvo = inicial.alvo;
  if (roteiro === "pan") {
    if (!compacta) {
      await aproximar(alvo, Math.max(1, Math.round(Math.log(0.40 / inicial.toda[2]) / Math.log(1.15))), "posicionar");
      await parar(10, "posicionar");
    }
    await arrastar([400, 275], [580, 329], 20, "pan-lento-ida");
    await arrastar([580, 329], [400, 275], 20, "pan-lento-volta");
    await arrastar([305, 225], [835, 483], 8, "pan-rapido-ida");
    await arrastar([835, 483], [305, 225], 8, "pan-rapido-volta");
  } else if (roteiro === "zoom") {
    const n = Math.max(1, Math.ceil(Math.log(1.1 / inicial.toda[2]) / Math.log(1.15)));
    for (let i = 0; i < n; i++) {
      await mouse.move(...alvo);
      await mouse.wheel(0, -100);
      const q = await registrar("zoom-aproxima", "wheel");
      alvo = q.alvo;
    }
    await parar(9, "zoom-perto");
    await aproximar(alvo, n, "zoom-abre", true);
    await parar(9, "zoom-aberto");
  } else if (roteiro === "pinca") {
    const tocar = (type, cx, cy, raio) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [-1, 1].map((s, id) =>
        ({ x: cx + s * raio, y: cy + s * raio / 3, id })),
    });
    await tocar("touchStart", 600, 340, 25);
    for (let i = 1; i <= 12; i++) {
      await tocar("touchMove", 600 + i * 4, 340 + i * 2, 25 + i * 12);
      await registrar("pinca-abre", "pointermove");
    }
    await parar(9, "pinca-parada");
    for (let i = 11; i >= 0; i--) {
      await tocar("touchMove", 600 + i * 4, 340 + i * 2, 25 + i * 12);
      await registrar("pinca-fecha", "pointermove");
    }
    await tocar("touchEnd");
  } else if (roteiro === "vai-volta") {
    if (compacta) {
      const [de, ate] = inicial.trajeto;
      await arrastar(de, ate, 12, "vai-volta-longe");
      await arrastar(ate, de, 12, "vai-volta-perto");
    } else {
      const n = Math.max(1, Math.round(Math.log(0.55 / inicial.toda[2]) / Math.log(1.15)));
      for (const [i, destino] of [0, 1, 0].entries()) {
        await pagina.keyboard.press(i === 1 ? "Home" : "v");
        await registrar("vai-volta-enquadrar");
        await aproximar(inicial.pontos[destino], n, `vai-volta-${destino ? "longe" : "perto"}`);
        await parar(9, "vai-volta-parada");
      }
    }
  } else if (roteiro === "toda" && compacta) {
    await pagina.keyboard.press("Home");
    await registrar("toda-enquadrar");
    await parar(32, "toda");
  } else {
    await pagina.keyboard.press("Home");
    await parar(32, roteiro, roteiro === "frente");
  }
  return quadros;
}
