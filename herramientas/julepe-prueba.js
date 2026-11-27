// Pruebas del julepe: muchas manos entre bots comprobando las reglas. node herramientas/julepe-prueba.js [manos] [jugadores]
const JL = require('./julepe-node.js');
const N = +process.argv[2] || 3000, NJ = +process.argv[3] || 5;
const fallos = []; const ok = (c, m) => { if (!c) fallos.push(m); };
JL.semillaJ(12345);
const niveles = Array.from({ length: NJ }, (_, k) => k % 2);          // mitad Normal (1), mitad Fácil (0)
JL.nuevaPartidaJ({ nombres: Array.from({ length: NJ }, (_, k) => 'J' + k), niveles, fichas: 0 });
const tipos = { nadie: 0, solo: 0, jugada: 0 }; let julepes = 0, empates = 0, entranMedia = 0, cambios = 0;
for (let m = 0; m < N; m++) {
  JL.repartirJ(); let J = JL.J;
  ok(J.jug.every(p => p.mano.length === 5), 'reparto de 5');
  const total0 = J.jug.reduce((a, p) => a + p.fichas, 0) + J.plato;
  while (J.fase === 'decidir') JL.decidirJ(J.turno, JL.botDecide(J.turno));
  if (J.fase === 'nadie') { tipos.nadie++; ok(J.jug.reduce((a, p) => a + p.fichas, 0) + J.plato === total0, 'fichas tras nadie'); continue; }
  if (J.fase === 'fin') { tipos.solo++; continue; }
  entranMedia += JL.entrantes().length;
  while (J.fase === 'cambio') { const d = JL.botCambia(J.turno); cambios += d.ids.length; JL.cambiarJ(J.turno, d.ids, d.muestra); }
  ok(JL.entrantes().every(i => J.jug[i].mano.length === 5), 'tras el cambio, 5 cartas');
  const vistas = new Set();
  while (J.fase === 'jugar') {
    const i = J.turno, L = JL.legalesJ(i);
    ok(L.length > 0, 'siempre hay jugada legal');
    // comprobar la regla: si tiene del palo de salida, todas las legales son de ese palo
    if (J.baza.length) { const palo = J.baza[0].c.s; if (J.jug[i].mano.some(c => c.s === palo)) ok(L.every(c => c.s === palo), 'asistir'); }
    const c = JL.botJuega(i);
    ok(L.some(x => x.id === c.id), 'el bot juega legal');
    ok(!vistas.has(c.id), 'carta repetida'); vistas.add(c.id);
    JL.jugarCartaJ(i, c.id);
  }
  tipos.jugada++;
  const r = J.resultado, ent = Object.keys(r.bazas).map(Number);
  ok(ent.reduce((a, i) => a + r.bazas[i], 0) === 5, '5 bazas');
  julepes += r.julepes.length; if (r.empate) empates++;
  ok(J.jug.reduce((a, p) => a + p.fichas, 0) + J.plato === total0, 'se conservan las fichas');
}
const J = JL.J, fin = J.jug.map((p, k) => `${p.nombre}(${niveles[k] ? 'Normal' : 'Fácil'}) ${p.fichas > 0 ? '+' : ''}${p.fichas}`).join('  ');
console.log({ manos: N, ...tipos, entranDeMedia: (entranMedia / tipos.jugada).toFixed(2), julepesPorMano: (julepes / tipos.jugada).toFixed(2), empates, cartasCambiadas: (cambios / tipos.jugada).toFixed(1) });
console.log('fichas al final:', fin, '| plato', J.plato);
console.log(fallos.length ? 'FALLOS: ' + [...new Set(fallos)].join(', ') + ' (' + fallos.length + ')' : '✅ sin fallos');
