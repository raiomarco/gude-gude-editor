const casos = [];
for (const dpr of [1, 2]) {
  for (const pista of ['cima4', 'tudo-caro']) {
    for (const modo of ['simples', '3d']) {
      for (const tipo of ['normal', 'queda']) casos.push({ caso: `${tipo}/${pista}/1000/${modo}/${dpr}` });
    }
  }
}
casos.unshift({ caso: 'editor', perfis: ['surge', 'b'] },
  { caso: 'abrir/editor200/200/simples/1', perfis: ['surge', 'b'] });
console.log(JSON.stringify(casos));
