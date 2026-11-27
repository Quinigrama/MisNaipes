// MisNaipes · Julepe — rivales. Nivel 0 (Fácil): casi al azar. Nivel 1 (Normal): cuenta lo que vale su mano y juega con cabeza.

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
  const p = J.jug[i], nivel = p.nivel ?? 1, mano = p.mano;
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

if (typeof module !== 'undefined') module.exports = { botDecide, botCambia, botJuega, bazasEsperadas };
