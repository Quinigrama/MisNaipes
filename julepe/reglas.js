// MisNaipes · Julepe — reglas (motor). Sirve en la web y en Node (simulaciones y pruebas).
//
// Reglas (decididas con Rober el 27/11/2026):
// - Baraja española de 40. De 3 a 6 jugadores, 5 cartas cada uno. La carta siguiente se vuelve: es la MUESTRA y su palo, el TRIUNFO.
// - Fuerza de las cartas: as, tres, rey, caballo, sota, 7, 6, 5, 4, 2.
// - Plato: si está vacío, cada uno pone la puesta (1 ficha) antes de repartir.
// - Cada uno, empezando por el de la derecha del que reparte (la «mano»), dice si ENTRA o PASA. El que reparte habla el último.
//   · Si nadie entra: cada uno vuelve a poner la puesta, se reparte de nuevo y el plato crece.
//   · Si solo entra uno: se lleva el plato sin jugar.
// - CAMBIO: los que entran, por orden, se descartan de las cartas que quieran (0 a 5) y roban del mazo. El que reparte, si entra,
//   puede quedarse la muestra a cambio de una de sus cartas. No se pueden cambiar más cartas de las que quedan en el mazo.
// - Se juegan 5 bazas entre los que entraron. Obligaciones: asistir al palo; si se puede, montar (echar una más alta);
//   si no se tiene del palo, fallar con triunfo (y montar al triunfo si ya hay uno); si no se puede ganar el triunfo, cualquier carta.
// - Al acabar: el que haga más bazas, solo, se lleva el plato. Si hay empate en lo más alto, el plato se queda para la mano siguiente.
//   Quien entró y hace menos de 2 bazas «HACE JULEPE»: paga lo que había en el plato, que va al plato de la mano siguiente.

const PALOS_J = ['oros', 'copas', 'espadas', 'bastos'];
const RANGOS_J = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
const FUERZA_J = [1, 3, 12, 11, 10, 7, 6, 5, 4, 2];            // de más a menos
const fuerzaJ = c => 10 - FUERZA_J.indexOf(c.r);                 // as 10, tres 9, rey 8 … dos 1
const NOMBRE_R = { 1: 'as', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 10: 'sota', 11: 'caballo', 12: 'rey' };
const nombreCartaJ = c => `${NOMBRE_R[c.r]} de ${PALOS_J[c.s]}`;

let JR = Math.random;                                            // azar (se puede fijar con semillaJ para pruebas)
function semillaJ(s) { let x = s >>> 0 || 1; JR = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function azarFuerte() {
  try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); }
}
function usarAzarFuerte() { JR = azarFuerte; }

function barajaJ() { const b = []; let id = 0; for (let s = 0; s < 4; s++) for (const r of RANGOS_J) b.push({ id: id++, s, r }); return b; }
function barajar(b) { for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(JR() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; }

let J = null;   // la partida en curso
const sigJ = i => (i + 1) % J.jug.length;

// opciones: { nombres: ['Rober', 'Matilde', …], humanos: [true, false, …], niveles: [..], puesta: 1, fichas: 20 }
function nuevaPartidaJ(op) {
  const n = op.nombres.length;
  J = {
    jug: op.nombres.map((nombre, i) => ({ nombre, humano: !!(op.humanos && op.humanos[i]), nivel: op.niveles ? op.niveles[i] : 1, fichas: op.fichas ?? 20, mano: [] })),
    puesta: op.puesta || 1, plato: 0, dealer: Math.floor(JR() * n), manoN: 0, historial: []
  };
  return J;
}

function repartirJ() {
  const n = J.jug.length;
  if (J.plato === 0) for (const p of J.jug) { p.fichas -= J.puesta; J.plato += J.puesta; }
  J.manoN++;
  J.mazo = barajar(barajaJ());
  J.jug.forEach(p => { p.mano = []; p.decision = null; p.entra = false; p.bazas = 0; p.cambio = null; p.sin = []; p.descarte = []; });
  for (let v = 0; v < 5; v++) for (let k = 1; k <= n; k++) J.jug[(J.dealer + k) % n].mano.push(J.mazo.pop());
  J.muestra = J.mazo.pop();
  J.triunfo = J.muestra.s;
  J.muestraCogida = false;
  J.fase = 'decidir';
  J.turno = sigJ(J.dealer);
  J.baza = []; J.bazasJugadas = 0; J.salida = null; J.descartes = []; J.vistas = [J.muestra];
  J.platoInicial = J.plato;
  return J;
}

// ---- Entrar o pasar ----
function decidirJ(i, entra) {
  if (J.fase !== 'decidir' || J.turno !== i) return null;
  const p = J.jug[i]; p.decision = entra ? 'entra' : 'pasa'; p.entra = !!entra;
  if (i !== J.dealer) { J.turno = sigJ(i); return { sigue: true }; }
  // ha hablado el que reparte: ¿quién entra?
  const ent = entrantes();
  if (ent.length === 0) {                       // nadie: se vuelve a poner y se reparte otra vez
    for (const q of J.jug) { q.fichas -= J.puesta; J.plato += J.puesta; }
    J.fase = 'nadie';
    J.historial.push({ mano: J.manoN, tipo: 'nadie', plato: J.plato });
    J.dealer = sigJ(J.dealer);
    return { nadie: true };
  }
  if (ent.length === 1) {                       // uno solo: cobra el plato sin jugar
    const g = ent[0], cobra = J.plato;
    J.jug[g].fichas += cobra; J.plato = 0;
    J.fase = 'fin';
    J.resultado = { tipo: 'solo', ganador: g, cobra, julepes: [] };
    J.historial.push({ mano: J.manoN, ...J.resultado });
    J.dealer = sigJ(J.dealer);
    return { solo: g };
  }
  J.fase = 'cambio';
  J.turno = ent[0];
  return { cambio: true };
}
// los que entran, en orden de juego (empezando por el de la derecha del que reparte)
function entrantes() { const r = []; for (let k = 1; k <= J.jug.length; k++) { const i = (J.dealer + k) % J.jug.length; if (J.jug[i].entra) r.push(i); } return r; }
function siguienteEntrante(i) { const e = entrantes(), k = e.indexOf(i); return e[(k + 1) % e.length]; }

// ---- Cambio: ids = cartas que se descartan; tomarMuestra (solo el que reparte): se queda la muestra a cambio de una de ellas ----
function cambiarJ(i, ids, tomarMuestra) {
  if (J.fase !== 'cambio' || J.turno !== i) return null;
  const p = J.jug[i];
  ids = [...new Set(ids)].filter(id => p.mano.some(c => c.id === id)).slice(0, 5);
  const coger = !!(tomarMuestra && i === J.dealer && !J.muestraCogida && ids.length >= 1);
  // no se pueden cambiar más cartas de las que quedan en el mazo (con 6 jugadores puede acabarse)
  ids = ids.slice(0, J.mazo.length + (coger ? 1 : 0));
  const fuera = p.mano.filter(c => ids.includes(c.id));
  p.mano = p.mano.filter(c => !ids.includes(c.id));
  J.descartes.push(...fuera); p.descarte = fuera;
  let nuevas = 0;
  if (coger) { p.mano.push(J.muestra); J.muestraCogida = true; nuevas = 1; }
  for (let k = nuevas; k < fuera.length && J.mazo.length; k++) p.mano.push(J.mazo.pop());
  p.cambio = { n: fuera.length, muestra: coger };
  const e = entrantes(), k = e.indexOf(i);
  if (k < e.length - 1) { J.turno = e[k + 1]; return { sigue: true }; }
  J.fase = 'jugar'; J.turno = e[0]; J.baza = []; J.salida = e[0];
  return { jugar: true };
}

// ---- Bazas ----
function ganaA(a, b, palo, triunfo) {               // ¿la carta a gana a la b? (b es la que va ganando)
  if (a.s === b.s) return fuerzaJ(a) > fuerzaJ(b);
  if (a.s === triunfo) return true;
  return false;
}
function gananteBaza(baza, triunfo) {               // baza: [{i, c}] en orden → índice en la baza
  let g = 0;
  for (let k = 1; k < baza.length; k++) if (ganaA(baza[k].c, baza[g].c, baza[0].c.s, triunfo)) g = k;
  return g;
}
// Cartas que puede echar la jugadora i ahora mismo
function legalesJ(i) {
  const mano = J.jug[i].mano;
  if (!J.baza.length) return mano.slice();
  const palo = J.baza[0].c.s, tr = J.triunfo, gana = J.baza[gananteBaza(J.baza, tr)].c;
  const delPalo = mano.filter(c => c.s === palo);
  if (delPalo.length) {
    if (gana.s === palo) { const mas = delPalo.filter(c => fuerzaJ(c) > fuerzaJ(gana)); if (mas.length) return mas; }
    return delPalo;                                   // asistir (si ya han fallado, cualquiera del palo)
  }
  const triunfos = mano.filter(c => c.s === tr);
  if (triunfos.length) {
    if (gana.s === tr) { const mas = triunfos.filter(c => fuerzaJ(c) > fuerzaJ(gana)); return mas.length ? mas : mano.slice(); }
    return triunfos;                                  // fallar
  }
  return mano.slice();
}
function jugarCartaJ(i, id) {
  if (J.fase !== 'jugar' || J.turno !== i) return null;
  const c = J.jug[i].mano.find(x => x.id === id);
  if (!c || !legalesJ(i).some(x => x.id === id)) return null;
  // lo que se deduce para quien mira la mesa: si no asiste, no tiene de ese palo; si además no falla pudiendo, tampoco triunfos
  if (J.baza.length) {
    const palo = J.baza[0].c.s, sin = J.jug[i].sin || (J.jug[i].sin = []);
    if (c.s !== palo && !sin.includes(palo)) sin.push(palo);
    const ganaTr = J.baza[gananteBaza(J.baza, J.triunfo)].c.s === J.triunfo;
    if (c.s !== palo && c.s !== J.triunfo && !ganaTr && !sin.includes(J.triunfo)) sin.push(J.triunfo);
  }
  J.jug[i].mano = J.jug[i].mano.filter(x => x.id !== id);
  J.baza.push({ i, c }); J.vistas.push(c);
  const ent = entrantes();
  if (J.baza.length < ent.length) { J.turno = siguienteEntrante(i); return { sigue: true }; }
  // baza completa
  const g = J.baza[gananteBaza(J.baza, J.triunfo)].i;
  J.jug[g].bazas++; J.bazasJugadas++;
  J.ultimaBaza = { cartas: J.baza.slice(), gana: g };
  J.baza = []; J.turno = g; J.salida = g;
  if (J.bazasJugadas < 5) return { baza: g };
  return { baza: g, fin: finManoJ() };
}

function finManoJ() {
  const ent = entrantes(), b = ent.map(i => J.jug[i].bazas), max = Math.max(...b);
  const top = ent.filter(i => J.jug[i].bazas === max);
  const julepes = ent.filter(i => J.jug[i].bazas < 2);
  const platoJugado = J.plato;
  let ganador = null, cobra = 0;
  if (top.length === 1) { ganador = top[0]; cobra = J.plato; J.jug[ganador].fichas += cobra; J.plato = 0; }
  for (const i of julepes) { J.jug[i].fichas -= platoJugado; J.plato += platoJugado; }   // pagan lo que había en el plato
  J.fase = 'fin';
  J.resultado = { tipo: 'jugada', ganador, cobra, empate: top.length > 1 ? top : null, julepes, paga: platoJugado, bazas: Object.fromEntries(ent.map(i => [i, J.jug[i].bazas])) };
  J.historial.push({ mano: J.manoN, ...J.resultado });
  J.dealer = sigJ(J.dealer);
  return J.resultado;
}

if (typeof module !== 'undefined') module.exports = {
  get J() { return J; }, set J(v) { J = v; }, PALOS_J, fuerzaJ, nombreCartaJ, semillaJ, usarAzarFuerte, barajaJ,
  nuevaPartidaJ, repartirJ, decidirJ, cambiarJ, legalesJ, jugarCartaJ, entrantes, gananteBaza, ganaA
};
