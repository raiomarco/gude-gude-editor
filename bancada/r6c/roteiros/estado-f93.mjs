const bolas = ["x","y","ax","ay","g","ag","tempo","lenta","parada"];
const listas = ["chegaram","sairam","quedas","saltos","portadas","mortes","batidas","toquesNoPino","pedacos"];
export function conferirEstado(F, sim, destino, comparar = false) {
  let i = 0;
  function n(campo) {
    const valor = campo === undefined || campo === null ? NaN : Number(campo);
    if (comparar) {
      if (!Object.is(destino[i], valor)) throw Error(JSON.stringify({passo:sim.passos,campo:i,base:destino[i],candidata:valor}));
    } else destino[i] = valor;
    i++;
  }
  n(sim.passos); n(sim.tempo); n(sim.tempoDaLargada ?? NaN); n(+sim.largou); n(sim.bolinhas.length);
  n(parseInt(F.assinatura(sim),16));
  for (const k of listas) n(sim[k]?.length ?? -1);
  for (const b of sim.bolinhas) {
    n(b.id); n(+b.viva); n(+b.chegou);
    for (const k of bolas) n(b[k] ?? NaN);
    const corpo = b.viva ? b.corpo : null;
    const p = corpo?.translation(), v = corpo?.linvel();
    n(p?.x ?? NaN); n(p?.y ?? NaN); n(v?.x ?? NaN); n(v?.y ?? NaN);
    n(corpo?.rotation() ?? NaN); n(corpo?.angvel() ?? NaN);
  }
  for (const p of sim.pecas) {
    n(p.caida); n(p.ligada); n(p.partes?.length ?? 0);
    for (const parte of p.partes ?? [p]) {
      n(parte.ligada); n(parte.colisor.handle); n(parte.colisor.isEnabled());
    }
  }
  for (const b of sim.bolinhas) {
    n(b.ccd); n(b.corpo?.isCcdEnabled());
    n(b.voo?.portal?.bloco); n(b.voo?.azul?.bloco);
  }
  for (const r of sim.rotores) { n(r.angulo); n(r.anterior); }
  for (const c of sim.caixas) n(c.quebrou ?? NaN);
  for (const u of sim.bumpers) n(u.batida);
  for (const u of sim.botoes) n(u.apertado ?? NaN);
  for (const p of sim.portas) { n(p.inicio ?? NaN); n(p.deslize); n(p.corpo.rotation()); }
  return i;
}
export function vetorDoPasso({ valores, largura }, passo) {
  return new Float64Array(valores, passo * 8 * largura, largura);
}
