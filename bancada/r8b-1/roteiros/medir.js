  if (etapa === "tempo") {
    const perfilCPU = rtx ? "A" : "B";
    const ensaios = [
      ...["cima4","tudo-caro"].map(pista=>["tempo-passo",pista,["base","8","9","89","A2"]]),
      ...["cima4","tudo-caro"].map(pista=>["tempo-checkpoint", pista, ["base", "8", "9", "89", "todos", "A2"]]),
      ...["ligacao","tudo-caro","cima4"].map(pista=>["tempo-blocos",pista,["base","11","22","todos","A2"]]),
    ];
    const medirCPU = () => ({ data: new Date().toISOString(), carga: loadavg()[0],
      kHz: Array.from({length:8},(_,i) => Number(readFileSync('/sys/devices/system/cpu/cpu'+(8+i)+'/cpufreq/scaling_cur_freq','utf8'))) });
    const feitas = readFileSync(process.env.GANHOS,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
    rodadas: for (let par = 1; par <= 3; par++) for (const [cena, gesto, ids] of ensaios) {
      const ordem = par === 2 ? ids.toReversed() : par === 3 ? [...ids.slice(3), ...ids.slice(0,3)] : ids;
      for (const id of ordem) {
        if (feitas.some(a=>a.valida && a.cena===cena && a.gesto===gesto && a.par===par && a.id===id)) continue;
        if (loadavg()[0] >= 10) break rodadas;
        const cpu = [medirCPU()], intervalo = setInterval(()=>cpu.push(medirCPU()),500);
        let dados;
        try { dados = await tomar(id === "A2" ? "base" : id, { cena, gesto }); }
        finally { clearInterval(intervalo); }
        cpu.push(medirCPU());
        const valida = cpu.every(x=>x.carga < 10 && x.kHz.every(y=>y>0));
        anotar({tipo:"ganho", perfilCPU, par, cena, gesto, id, cpu, valida, dados});
        if (!valida) break rodadas;
      }
    }
  }
