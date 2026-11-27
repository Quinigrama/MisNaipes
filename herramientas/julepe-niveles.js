// Liga de niveles: cada nivel en una silla, rotando asientos. node niveles.js [manos] [jugadores] [niveles separados por comas]
const M = require('./julepe-node.js');
const H = +process.argv[2] || 400, N = +process.argv[3] || 4, NV = (process.argv[4] || '1,2,3,1').split(',').map(Number);
M.semillaJ(+process.argv[5] || 99);
const tot = {}; NV.forEach(v => tot[v] = 0);
const t0 = Date.now(); let jugadas = 0;
M.nuevaPartidaJ({ nombres: NV.map((v, k) => 'J' + k), niveles: NV, fichas: 0 });
for (let h = 0; h < H; h++) {
  // rotar quién se sienta dónde para que no influya el sitio
  const rot = h % N; M.J.jug.forEach((p, k) => p.nivel = NV[(k + rot) % N]);
  const antes = M.J.jug.map(p => p.fichas), plato0 = M.J.plato;
  M.repartirJ();
  while (M.J.fase === 'decidir') M.decidirJ(M.J.turno, M.botDecide(M.J.turno));
  while (M.J.fase === 'cambio') { const r = M.botCambia(M.J.turno); M.cambiarJ(M.J.turno, r.ids, r.muestra); }
  while (M.J.fase === 'jugar') { M.jugarCartaJ(M.J.turno, M.botJuega(M.J.turno).id); jugadas++; }
  M.J.jug.forEach((p, k) => tot[p.nivel] += p.fichas - antes[k]);
}
const cuenta = {}; NV.forEach(v => cuenta[v] = (cuenta[v] || 0) + 1);
console.log(`${N} jug, ${H} manos, ${((Date.now() - t0) / 1000).toFixed(1)} s ·`, Object.keys(tot).map(v => `${['Fácil','Normal','Difícil','Experta'][v]}: ${(tot[v] / cuenta[v] / H).toFixed(3)}/mano`).join('  '));
