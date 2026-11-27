// MisNaipes · Julepe — rivales. Nivel 0 (Fácil): casi al azar. Nivel 1 (Normal): cuenta lo que vale su mano y juega con cabeza.
// Nivel 3 (Experta): decide si entra, qué cambia y cada carta imaginando muchas veces las cartas que no ve
//   (respetando los palos que se sabe que a alguien le faltan) y jugando la mano entera (Monte Carlo).
// Nivel 2 (Difícil): la mitad de las manos como la Experta y la otra mitad como la Normal.

// Bazas que se esperan de una carta (aproximado): los triunfos altos casi seguro; el as de otro palo, a veces.
function valorBaza(c, triunfo, mano) {
  const f = fuerzaJ(c);                 // as 10 … dos 1
  if (c.s === triunfo) return [0, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.6, 0.75, 0.9, 1][f];
  if (f === 10) return 0.65;                                             // as de otro palo
  if (f === 9) return mano.some(x => x.s === c.s && fuerzaJ(x) === 10) ? 0.55 : 0.3;   // tres (mejor con el as)
  if (f === 8) return 0.12;                                              // rey
  return 0;
}
function bazasEsperadas(mano, triunfo) { return mano.reduce((a, c) => a + valorBaza(c, triunfo, mano), 0); }

// ¿Entra? Cuenta también lo que mejorará con el cambio y cuántos han entrado ya
function botDecide(i) {
  const p = J.jug[i], nivel = nivelDe(i), mano = p.mano;
  if (MCN[nivel] && MCN[nivel].d) return mcDecide(i, MCN[nivel].d);
  if (nivel === 0) return bazasEsperadas(mano, J.triunfo) > 1.1 ? JR() < 0.75 : JR() < 0.25;
  let e = bazasEsperadas(mano, J.triunfo);
  if (i === J.dealer && J.muestra) e += Math.max(0, valorBaza(J.muestra, J.triunfo, mano) - Math.min(...mano.map(c => valorBaza(c, J.triunfo, mano))));
  const yaEntran = J.jug.filter((q, k) => k !== i && q.entra).length;
  const faltan = (() => { let n = 0; for (let k = sigJ(i); k !== sigJ(J.dealer); k = sigJ(k)) n++; return i === J.dealer ? 0 : n; })();
  const rivales = yaEntran + faltan * 0.45;                              // cuántas rivales se espera que jueguen
  let umbral = 1.35 + 0.18 * rivales;                                     // con más gente, más difícil hacer 2
  if (yaEntran === 0 && faltan === 0) umbral = 0.6;
  else if (faltan === 0 && yaEntran === 1) umbral = Math.min(umbral, 0.8);   // última en hablar y solo entra una: no regalarle el plato                       // eres el último y nadie ha entrado: el plato es tuyo casi gratis
  return e >= umbral;
}

// Cambio: se queda con lo que puede ganar y cambia el resto
function botCambia(i) {
  const p = J.jug[i], tr = J.triunfo, mano = p.mano;
  const nv = nivelDe(i);
  if (MCN[nv]) return mcCambia(i, MCN[nv].c);
  if ((p.nivel ?? 1) === 0) { const ids = mano.filter(c => c.s !== tr && fuerzaJ(c) < 8).map(c => c.id); return { ids, muestra: i === J.dealer && ids.length > 0 && J.muestra.s === tr }; }
  const v = c => valorBaza(c, tr, mano);
  const malas = mano.filter(c => v(c) < 0.3).sort((a, b) => v(a) - v(b));
  let muestra = false;
  if (i === J.dealer && !J.muestraCogida) {
    const peor = mano.slice().sort((a, b) => v(a) - v(b))[0];
    if (valorBaza(J.muestra, tr, mano) > v(peor) + 0.1) { muestra = true; if (!malas.includes(peor)) malas.unshift(peor); }
  }
  return { ids: malas.map(c => c.id), muestra };
}

// Jugar una carta
function botJuega(i) {
  const p = J.jug[i], L = legalesJ(i), tr = J.triunfo;
  const nv = nivelDe(i);
  if (MCN[nv] && L.length > 1) return mcJuega(i, MCN[nv].j);
  if ((p.nivel ?? 1) === 0) return L[Math.floor(JR() * L.length)];
  const bajo = cs => cs.slice().sort((a, b) => (a.s === tr) - (b.s === tr) || fuerzaJ(a) - fuerzaJ(b))[0];   // la que menos duele soltar
  const ent = entrantes();
  if (!J.baza.length) {
    // salir: con el as de triunfo o triunfos altos, arrastrar; si no, un as de otro palo; si no, la más baja
    const trs = L.filter(c => c.s === tr).sort((a, b) => fuerzaJ(b) - fuerzaJ(a));
    if (trs.length >= 2 && fuerzaJ(trs[0]) >= 9) return trs[0];
    const ases = L.filter(c => c.s !== tr && fuerzaJ(c) === 10);
    if (ases.length) return ases[0];
    const tres = L.filter(c => c.s !== tr && fuerzaJ(c) === 9 && cartaSalio(c.s, 10));
    if (tres.length) return tres[0];
    return bajo(L);
  }
  const g = J.baza[gananteBaza(J.baza, tr)].c, palo = J.baza[0].c.s;
  const ganadoras = L.filter(c => ganaA(c, g, palo, tr));
  const ultimo = J.baza.length === ent.length - 1;
  if (ganadoras.length) {
    // gana con la más justa; si no es la última en echar y la baza aún puede perderse, mejor con una que aguante
    const orden = ganadoras.slice().sort((a, b) => (a.s === tr) - (b.s === tr) || fuerzaJ(a) - fuerzaJ(b));
    if (ultimo) return orden[0];
    const segura = orden.find(c => esLaMasAlta(c, p.mano));
    return segura && p.bazas < 2 ? segura : orden[0];
  }
  return bajo(L);
}
// ¿ya salió esa carta (palo y fuerza)? Solo con lo que se ha visto en la mesa
function cartaSalio(s, f) {
  const vistas = (J.vistas || []);
  return vistas.some(c => c.s === s && fuerzaJ(c) === f);
}
// ¿es la carta más alta que queda de su palo?
function esLaMasAlta(c, mano) {
  for (let f = fuerzaJ(c) + 1; f <= 10; f++) if (!cartaSalio(c.s, f) && !mano.some(x => x.s === c.s && fuerzaJ(x) === f)) return false;
  return true;
}

// muestras de Monte Carlo por nivel: d = decidir si entra, c = cambio, j = cada carta (0 = como la Normal)
var MCN = { 3: { d: 160, c: 50, j: 60 } };
// La Difícil piensa como la Experta en la mitad de las manos (alternando) y como la Normal en las otras.
// (Probado: pensar con pocas muestras en todas las manos juega PEOR que la Normal; alternar queda justo entre las dos.)
function nivelDe(i) { const n = J.jug[i].nivel ?? 1; return n === 2 ? (J.manoN % 2 ? 3 : 1) : n; }

/* ---------- Difícil y Experta: imaginar lo que no se ve y jugar la mano muchas veces ---------- */
// Copia de la partida tal como la ve la jugadora yo: sus cartas y lo que hay en la mesa son de verdad;
// las manos ajenas, el mazo y los descartes ajenos se reparten al azar, respetando los palos que se sabe que no tienen.
function imaginar(yo) {
  const hist = J.historial; J.historial = [];          // el historial no hace falta y crece en cada mano
  let C; try { C = structuredClone(J); } finally { J.historial = hist; }
  const me = C.jug[yo];
  const fija = (C.muestraCogida && C.dealer !== yo && C.jug[C.dealer].mano.some(c => c.id === C.muestra.id)) ? C.muestra.id : null;
  const conocidas = new Set([...me.mano, ...C.vistas, ...me.descarte, C.muestra].map(c => c.id));
  const pool = barajaJ().filter(c => !conocidas.has(c.id));
  for (let k = pool.length - 1; k > 0; k--) { const r = Math.floor(JR() * (k + 1)); [pool[k], pool[r]] = [pool[r], pool[k]]; }
  const otros = C.jug.map((q, k) => k).filter(k => k !== yo).sort((a, b) => C.jug[b].sin.length - C.jug[a].sin.length);
  for (const k of otros) {
    const q = C.jug[k], objetivo = q.mano.length, nueva = [];
    if (k === C.dealer && fija !== null) nueva.push(q.mano.find(c => c.id === fija));
    for (let t = 0; t < 2; t++)                       // primero respetando los palos que se sabe que le faltan
      for (let x = 0; x < pool.length && nueva.length < objetivo; x++)
        if (t === 1 || !q.sin.includes(pool[x].s)) nueva.push(pool.splice(x--, 1)[0]);
    q.mano = nueva;
  }
  C.mazo = pool.splice(0, C.mazo.length);
  for (const q of C.jug) q.nivel = 1;                 // en la imaginación todas juegan como Normal
  return C;
}
// juega lo que queda de mano (con la copia puesta como partida) y dice cuánto vale para yo
function terminar(C, yo) {
  const real = J; J = C;
  try {
    let g = 0;                                         // salvavidas: nunca más de 100 pasos
    while (J.fase === 'decidir' && g++ < 100) decidirJ(J.turno, botDecide(J.turno));
    while (J.fase === 'cambio' && g++ < 100) { const r = botCambia(J.turno); cambiarJ(J.turno, r.ids, r.muestra); }
    while (J.fase === 'jugar' && g++ < 100) jugarCartaJ(J.turno, botJuega(J.turno).id);
    if (g >= 100 && typeof DEPURA !== 'undefined') DEPURA(J);
    return J.jug[yo].fichas + J.plato / J.jug.length;   // lo que queda en el plato se reparte en el futuro
  } finally { J = real; }
}
function conCopia(C, f) { const real = J; J = C; try { return f(); } finally { J = real; } }

function mcDecide(i, K) {
  let entra = 0, pasa = 0;
  for (let k = 0; k < K; k++) {
    const A = imaginar(i), B = structuredClone(A);
    conCopia(A, () => decidirJ(i, true)); conCopia(B, () => decidirJ(i, false));
    entra += terminar(A, i); pasa += terminar(B, i);
  }
  return entra > pasa;
}
function mcCambia(i, K) {
  const p = J.jug[i], tr = J.triunfo, v = c => valorBaza(c, tr, p.mano);
  const orden = p.mano.slice().sort((a, b) => v(a) - v(b));
  const cand = [];
  for (let n = 0; n <= Math.min(5, J.mazo.length); n++) cand.push({ ids: orden.slice(0, n).map(c => c.id), muestra: false });
  if (i === J.dealer && !J.muestraCogida) for (let n = 1; n <= Math.min(5, J.mazo.length + 1); n++) cand.push({ ids: orden.slice(0, n).map(c => c.id), muestra: true });
  const suma = cand.map(() => 0);
  for (let k = 0; k < K; k++) {
    const base = imaginar(i);
    cand.forEach((c, x) => { const C = structuredClone(base); conCopia(C, () => cambiarJ(i, c.ids, c.muestra)); suma[x] += terminar(C, i); });
  }
  return cand[suma.indexOf(Math.max(...suma))];
}
function mcJuega(i, K) {
  const L = legalesJ(i), suma = L.map(() => 0);
  for (let k = 0; k < K; k++) {
    const base = imaginar(i);
    L.forEach((c, x) => { const C = structuredClone(base); conCopia(C, () => jugarCartaJ(i, c.id)); suma[x] += terminar(C, i); });
  }
  return L[suma.indexOf(Math.max(...suma))];
}

if (typeof module !== 'undefined') module.exports = { botDecide, botCambia, botJuega, bazasEsperadas };
