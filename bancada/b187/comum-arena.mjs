// Controlador determinístico de arena (battle royale) usando APENAS ganchos públicos.
// Exercita: empurrões, alvos, vida, zona que fecha, eliminações no meio da corrida,
// queda de blocos, criação/remoção de corpos Rapier durante a corrida, consultas públicas
// (turboEmbaixo, emCimaDoPiso, direcoesDaPista) e registro de eventos a cada passo.
import { createHash } from "node:crypto";

export function criarControladorArena(sim, F, opcoes = {}) {
  const {
    semente = 42,
    modoVetor = "imediato",      // "imediato" | "guardado"
    forcaMult = 1,               // controle plantado: 1.01 (+1%)
    pularUmEliminado = false,    // controle plantado: pula 1 eliminação
    derrubar = true,             // derrubar blocos durante a corrida
    corposExtras = true,         // criar e remover corpos Rapier durante a corrida
    totalPassos = 1200,
  } = opcoes;

  const sorte = F.sorteador((semente ^ 0x9e3779b9) >>> 0);
  const n = sim.bolinhas.length;

  // Estado da arena indexado por b.id (não guarda referências a b para funcionar
  // também após transições de objeto; só guarda `v` quando modoVetor === "guardado").
  const vida = new Float64Array(n).fill(100);
  const alvo = new Int32Array(n).fill(-1);
  const vetoresGuardados = modoVetor === "guardado" ? new Array(n).fill(null) : null;
  let vetoresMutados = 0;

  // Centro inicial da zona que fecha = baricentro das bolinhas vivas no início
  let cx0 = 0, cy0 = 0, vivosInit = 0;
  for (const b of sim.bolinhas) {
    if (b.viva) { cx0 += b.x; cy0 += b.y; vivosInit++; }
  }
  const centroX = vivosInit ? cx0 / vivosInit : 0;
  const centroY = vivosInit ? cy0 / vivosInit : 0;

  // Raio inicial cobre a caixa das bolinhas + folga; fecha linearmente até 220 px
  let rMax = 400;
  for (const b of sim.bolinhas) {
    const d = Math.hypot(b.x - centroX, b.y - centroY);
    if (d > rMax) rMax = d;
  }
  const raioInicial = rMax + 350;
  const raioFinal = 220;

  // Lista determinística de blocos derrubáveis (evita derrubar tudo de uma vez)
  const blocosIds = (sim.pista.blocos || [])
    .filter((bl) => bl.tipo !== "comeco" && bl.tipo !== "final")
    .map((bl) => bl.id);
  const passosQueda = derrubar && blocosIds.length >= 2
    ? new Set([180, 420, 720, 960].filter((p) => p < totalPassos))
    : new Set();
  let proximoBlocoQueda = 0;

  // Passos em que forçamos 1 eliminação extra se nenhuma bolinha morreu por vida recente
  const passosEliminacaoAgendada = new Set([120, 300, 540, 810, 1050].filter((p) => p < totalPassos));
  let pulouEliminacao = false;

  // Corpos temporários criados e removidos no sim.mundo durante a corrida
  const corposTemporarios = [];

  // Função auxiliar pública de direção (criada uma vez)
  const dirPista = F.direcoesDaPista(sim.pista);

  function escolherAlvo(id) {
    if (n <= 1) return -1;
    for (let tent = 0; tent < 8; tent++) {
      const cand = Math.floor(sorte() * n);
      if (cand !== id && sim.bolinhas[cand]?.viva) return cand;
    }
    for (let i = 0; i < n; i++) {
      const cand = (id + 1 + i) % n;
      if (cand !== id && sim.bolinhas[cand]?.viva) return cand;
    }
    return -1;
  }

  for (let i = 0; i < n; i++) alvo[i] = escolherAlvo(i);

  // Estatísticas acumuladas + eventos do passo corrente
  const stats = {
    empurroes: 0,
    depoisChamadas: 0,
    eliminacoesArena: 0,
    blocosDerrubados: 0,
    corposCriados: 0,
    corposRemovidos: 0,
    turbosLidos: 0,
    pisoLido: 0,
    vetoresMutados: 0,
    empurroesPasso: 0,
    danosPasso: 0,
    eliminacoesPasso: 0,
    ultimoHashEvento: "",
  };

  let vxSoma = 0, vySoma = 0;

  const controlador = {
    stats,
    empurrar(b, v) {
      stats.empurroes++;
      stats.empurroesPasso++;

      // Leitura imediata (sempre usada no modo "imediato")
      const vx = v.x, vy = v.y;
      if (modoVetor === "guardado") {
        vetoresGuardados[b.id] = { ref: v, x0: vx, y0: vy };
      }

      const frac = Math.min(1, sim.passos / Math.max(1, totalPassos));
      const raioZona = raioInicial + (raioFinal - raioInicial) * frac;

      // Direção para o alvo vivo (ou para o centro da zona se fora dela)
      const dxC = centroX - b.x, dyC = centroY - b.y;
      const distC = Math.hypot(dxC, dyC) || 1;
      const foraZona = distC > raioZona;

      let ux = dxC / distC, uy = dyC / distC;
      if (!foraZona) {
        let aId = alvo[b.id];
        if (aId < 0 || !sim.bolinhas[aId]?.viva) {
          aId = alvo[b.id] = escolherAlvo(b.id);
        }
        if (aId >= 0) {
          const al = sim.bolinhas[aId];
          const dx = al.x - b.x, dy = al.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d > 1e-3) { ux = dx / d; uy = dy / d; }
        }
      }

      // Consulta pública de turbo (se a pista tem gradeDosTurbos)
      let multTurbo = 1;
      if (sim.gradeDosTurbos) {
        const t = F.turboEmbaixo(sim, b);
        if (t) { multTurbo = 1.35; stats.turbosLidos++; }
      }

      // Empurrão calibrado (mesma ordem de grandeza da corrida) + pequeno termo dependente de v
      const baseForca = (foraZona ? 11.5 : 8.2) * multTurbo * forcaMult;
      const k = baseForca * b.massa * F.PASSO;
      // Mistura leve da velocidade atual para garantir sensibilidade a v
      const ix = (ux - vx * 0.015) * k;
      const iy = (uy - vy * 0.015) * k;
      b.corpo.applyImpulse({ x: ix, y: iy }, true);

      vxSoma += vx;
      vySoma += vy;
    },

    depois() {
      stats.depoisChamadas++;
      const passoAtual = sim.passos;
      const frac = Math.min(1, passoAtual / Math.max(1, totalPassos));
      const raioZona = raioInicial + (raioFinal - raioInicial) * frac;

      // 1. Modo vetor-guardado: usa a referência `v` retida durante empurrar()
      if (modoVetor === "guardado") {
        for (let i = 0; i < n; i++) {
          const reg = vetoresGuardados[i];
          if (!reg) continue;
          vetoresGuardados[i] = null;
          const b = sim.bolinhas[i];
          if (reg.ref.x !== reg.x0 || reg.ref.y !== reg.y0) vetoresMutados++;
          if (b.viva && b.corpo) {
            // Aplica impulso proporcional à velocidade retida (se o vetor foi mutado, muda a física!)
            const mag = Math.hypot(reg.ref.x, reg.ref.y);
            if (mag > 0.5) {
              const s = 0.08 * b.massa * F.PASSO;
              b.corpo.applyImpulse({ x: -reg.ref.y * s, y: reg.ref.x * s }, true);
            }
          }
        }
        stats.vetoresMutados = vetoresMutados;
      }

      // 2. Dano de zona que fecha + reescolha periódica de alvo + consulta de piso/direção
      let vivos = 0;
      const idsVivos = [];
      for (let i = 0; i < n; i++) {
        const b = sim.bolinhas[i];
        if (!b.viva) continue;
        vivos++;
        idsVivos.push(i);
        const distC = Math.hypot(b.x - centroX, b.y - centroY);
        if (distC > raioZona) {
          vida[i] -= 1.25;
          stats.danosPasso++;
        }
        if ((passoAtual + i) % 90 === 0) alvo[i] = escolherAlvo(i);
        if ((passoAtual + i) % 30 === 0) {
          if (F.emCimaDoPiso(sim, b.x, b.y)) stats.pisoLido++;
          dirPista(b.x, b.y);
        }
      }

      // 3. Dano de contato entre vizinhos próximos (amostra determinística O(n))
      if (idsVivos.length >= 2) {
        for (let k = 0; k < idsVivos.length; k++) {
          const i = idsVivos[k];
          const j = alvo[i];
          if (j < 0 || !sim.bolinhas[j]?.viva) continue;
          const a = sim.bolinhas[i], b = sim.bolinhas[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const lim = F.RAIO * 2.5;
          if (dx * dx + dy * dy <= lim * lim) {
            vida[j] -= 6.0;
            vida[i] -= 2.0;
            stats.danosPasso += 2;
          }
        }
      }

      // 4. Eliminações no meio da corrida (mantém pelo menos 2 vivas para a batalha seguir)
      const eliminarAgora = [];
      for (const i of idsVivos) {
        if (vivos - eliminarAgora.length <= 2) break;
        if (vida[i] <= 0) eliminarAgora.push(i);
      }
      if (passosEliminacaoAgendada.has(passoAtual) && eliminarAgora.length === 0 && vivos > 3) {
        const vitima = idsVivos[Math.floor(sorte() * idsVivos.length)];
        eliminarAgora.push(vitima);
      }
      for (const i of eliminarAgora) {
        if (pularUmEliminado && !pulouEliminacao) {
          pulouEliminacao = true;
          vida[i] = 25;
          continue;
        }
        const b = sim.bolinhas[i];
        if (b.viva) {
          F.eliminar(sim, b);
          stats.eliminacoesArena++;
          stats.eliminacoesPasso++;
        }
      }

      // 5. Criação e remoção de corpos no sim.mundo durante a corrida
      if (corposExtras && sim.mundo && sim.RAPIER) {
        if (passoAtual % 60 === 30 && idsVivos.length > 0) {
          const ref = sim.bolinhas[idsVivos[passoAtual % idsVivos.length]];
          if (ref?.viva) {
            const R = sim.RAPIER;
            const ang = (passoAtual * 0.37) % (Math.PI * 2);
            const ox = ref.x + Math.cos(ang) * 90;
            const oy = ref.y + Math.sin(ang) * 90;
            const corpo = sim.mundo.createRigidBody(
              R.RigidBodyDesc.dynamic()
                .setTranslation(ox / F.ESCALA, oy / F.ESCALA)
                .setLinearDamping(0.4),
            );
            sim.mundo.createCollider(
              R.ColliderDesc.ball(28 / F.ESCALA).setRestitution(0.6).setFriction(0.1).setDensity(2),
              corpo,
            );
            corpo.applyImpulse({ x: -Math.cos(ang) * 3, y: -Math.sin(ang) * 3 }, true);
            corposTemporarios.push({ corpo, expiraEm: passoAtual + 45 });
            stats.corposCriados++;
          }
        }
        for (let k = corposTemporarios.length - 1; k >= 0; k--) {
          if (passoAtual >= corposTemporarios[k].expiraEm) {
            sim.mundo.removeRigidBody(corposTemporarios[k].corpo);
            corposTemporarios.splice(k, 1);
            stats.corposRemovidos++;
          }
        }
      }

      // 6. Queda de blocos agendada durante a corrida
      if (passosQueda.has(passoAtual) && proximoBlocoQueda < blocosIds.length) {
        const qtd = Math.max(1, Math.min(3, Math.floor(blocosIds.length / 8)));
        const lote = new Set();
        for (let k = 0; k < qtd && proximoBlocoQueda < blocosIds.length; k++) {
          lote.add(blocosIds[proximoBlocoQueda++]);
        }
        if (lote.size) {
          F.derrubarBlocos(sim, lote);
          stats.blocosDerrubados += lote.size;
        }
      }

      // 7. Hash dos eventos deste passo
      const h = createHash("sha1");
      h.update(
        `${passoAtual}|${stats.empurroesPasso}|${stats.danosPasso}|${stats.eliminacoesPasso}|${stats.blocosDerrubados}|${stats.corposCriados}|${stats.corposRemovidos}|${sim.quedas.length}|${(sim.mortes || []).length}|${vxSoma.toFixed(6)}|${vySoma.toFixed(6)}`,
      );
      stats.ultimoHashEvento = h.digest("hex").slice(0, 12);
      stats.empurroesPasso = 0;
      stats.danosPasso = 0;
      stats.eliminacoesPasso = 0;
      vxSoma = 0;
      vySoma = 0;
    },
  };

  return controlador;
}
