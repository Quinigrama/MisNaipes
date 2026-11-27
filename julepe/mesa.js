// Julepe · la mesa (pantalla). Las reglas están en reglas.js y las rivales en bots.js.
// Tú eres siempre la jugadora 0; las demás van en orden de juego (la 1 juega justo después de ti).
'use strict';
usarAzarFuerte();

const $ = id => document.getElementById(id);
const LETRA_J = 'oceb';
const imgCarta = c => `../naipes/${String(c.r).padStart(2, '0')}${LETRA_J[c.s]}.jpg`;
const NOMBRES_BOT = ['Carmen', 'Paco', 'Lola', 'Manolo', 'Pepa'];
const NIVELES = ['🟢 Fácil', '🟡 Normal', '🔴 Difícil', '🧠 Experta'], EMO_NIV = ['🟢', '🟡', '🔴', '🧠'];
const CLAVE_PREF = 'mn-julepe-pref', CLAVE_PARTIDA = 'mn-julepe-partida';
const leer = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

let PREF = Object.assign({ n: 4, nivel: 1, nombre: 'Yo' }, leer(CLAVE_PREF));
let reloj = null;            // temporizador de la jugada de la máquina
let marcadas = new Set();    // cartas que vas a cambiar
let cogerMuestra = false;
let pausaBaza = false;       // enseñando la baza recién terminada
let fichasAntes = null;      // para el resumen de la mano
let ultimaFase = null;

/* ---------- Inicio ---------- */
function pintarInicio() {
  $('optN').innerHTML = [3, 4, 5, 6].map(n => `<button data-n="${n}" class="${PREF.n === n ? 'sel' : ''}">${n}</button>`).join('');
  $('optNivel').innerHTML = NIVELES.map((t, v) => [v, t]).map(([v, t]) => `<button data-nv="${v}" class="${PREF.nivel === v ? 'sel' : ''}">${t}</button>`).join('');
  $('nombre').value = PREF.nombre;
  const p = leer(CLAVE_PARTIDA);
  $('bSeguir').classList.toggle('oculto', !p);
  if (p) $('bSeguir').textContent = `Seguir la partida (${p.nombres.length} jugadores, mano ${p.manoN + 1})`;
}
$('optN').onclick = e => { const b = e.target.closest('button'); if (b) { PREF.n = +b.dataset.n; guardar(CLAVE_PREF, PREF); pintarInicio(); } };
$('optNivel').onclick = e => { const b = e.target.closest('button'); if (b) { PREF.nivel = +b.dataset.nv; guardar(CLAVE_PREF, PREF); pintarInicio(); } };
$('nombre').oninput = () => { PREF.nombre = $('nombre').value.trim() || 'Yo'; guardar(CLAVE_PREF, PREF); };

$('bEmpezar').onclick = () => {
  if (leer(CLAVE_PARTIDA) && !confirm('Hay una partida guardada. ¿Empezar una nueva desde cero?')) return;
  const n = PREF.n;
  nuevaPartidaJ({
    nombres: [PREF.nombre, ...NOMBRES_BOT.slice(0, n - 1)],
    humanos: [true, ...Array(n - 1).fill(false)],
    niveles: [1, ...Array(n - 1).fill(PREF.nivel)],
    puesta: 1, fichas: 20
  });
  arrancarMano();
};
$('bSeguir').onclick = () => {
  const p = leer(CLAVE_PARTIDA); if (!p) return;
  nuevaPartidaJ({ nombres: p.nombres, humanos: p.nombres.map((_, i) => i === 0), niveles: p.niveles, puesta: p.puesta, fichas: 0 });
  p.fichas.forEach((f, i) => J.jug[i].fichas = f);
  J.plato = p.plato; J.dealer = p.dealer; J.manoN = p.manoN;
  arrancarMano();
};
$('bSalir').onclick = () => {
  if (J && J.fase !== 'fin' && J.fase !== 'nadie' && !confirm('¿Salir? La mano a medias no cuenta; la partida sigue donde acabó la mano anterior.')) return;
  clearTimeout(reloj); cerrarVelo(); ir('inicio');
};
function ir(id) { for (const s of document.querySelectorAll('section')) s.classList.toggle('oculto', s.id !== id); if (id === 'inicio') pintarInicio(); scrollTo(0, 0); }

function guardarPartida() {
  guardar(CLAVE_PARTIDA, { nombres: J.jug.map(p => p.nombre), niveles: J.jug.map(p => p.nivel), puesta: J.puesta, fichas: J.jug.map(p => p.fichas), plato: J.plato, dealer: J.dealer, manoN: J.manoN });
}

/* ---------- Bucle de juego ---------- */
function arrancarMano() {
  clearTimeout(reloj); cerrarVelo();
  if (ultimaFase !== 'nadie' || !fichasAntes) fichasAntes = J.jug.map(p => p.fichas);
  marcadas.clear(); cogerMuestra = false; pausaBaza = false;
  repartirJ();
  ir('mesa');
  paso();
}

function paso() {
  pintar();
  ultimaFase = J.fase;
  if (J.fase === 'nadie') return verNadie();
  if (J.fase === 'fin') return verResultado();
  const t = J.turno;
  if (J.jug[t].humano) return;                         // te toca: esperar a que toques
  const yoJuego = J.jug[0].entra || J.fase === 'decidir';
  const espera = J.fase === 'jugar' ? (yoJuego ? 800 : 550) : 650;
  reloj = setTimeout(() => jugadaMaquina(t), espera);
}

function jugadaMaquina(t) {
  if (J.fase === 'decidir') decidirJ(t, botDecide(t));
  else if (J.fase === 'cambio') { const r = botCambia(t); cambiarJ(t, r.ids, r.muestra); }
  else if (J.fase === 'jugar') return tras(jugarCartaJ(t, botJuega(t).id));
  paso();
}

// después de echar una carta: si se ha cerrado una baza, se enseña un momento
function tras(r) {
  if (r && r.baza !== undefined) {
    pausaBaza = true; pintar();
    reloj = setTimeout(() => { pausaBaza = false; paso(); }, J.jug[0].entra ? 1500 : 1000);
    return;
  }
  paso();
}

/* ---------- Lo que haces tú ---------- */
$('mano').onclick = e => {
  const el = e.target.closest('.carta'); if (!el || pausaBaza) return;
  const id = +el.dataset.id;
  if (J.fase === 'cambio' && J.turno === 0) {
    if (marcadas.has(id)) marcadas.delete(id);
    else if (marcadas.size < maxCambio()) marcadas.add(id);
    if (!marcadas.size) cogerMuestra = false;
    pintar();
  } else if (J.fase === 'jugar' && J.turno === 0) {
    if (!legalesJ(0).some(c => c.id === id)) return aviso();
    tras(jugarCartaJ(0, id));
  }
};
const maxCambio = () => Math.min(5, J.mazo.length + (cogerMuestra ? 1 : 0));

$('botones').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'entro' || a === 'paso') { decidirJ(0, a === 'entro'); paso(); }
  else if (a === 'muestra') {
    cogerMuestra = !cogerMuestra;
    if (cogerMuestra && !marcadas.size) { /* hace falta soltar una: se marca la peor */ const m = J.jug[0].mano.slice().sort((x, y) => (x.s === J.triunfo) - (y.s === J.triunfo) || fuerzaJ(x) - fuerzaJ(y))[0]; marcadas.add(m.id); }
    pintar();
  }
  else if (a === 'cambiar') { cambiarJ(0, [...marcadas], cogerMuestra); marcadas.clear(); cogerMuestra = false; paso(); }
};
function aviso() { const m = $('msj'); m.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 250 }); }

/* ---------- Pintar la mesa ---------- */
const PALO_TXT = ['oros', 'copas', 'espadas', 'bastos'];
function cartaEnMesa(i) {                       // la carta que la jugadora i tiene echada en la baza
  const baza = pausaBaza ? J.ultimaBaza.cartas : J.baza;
  return baza.find(x => x.i === i);
}
function etiquetas(i) {
  const p = J.jug[i], t = [];
  if (i === J.dealer) t.push('<span class="etq reparte">reparte</span>');
  if (p.decision) t.push(`<span class="etq ${p.decision}">${p.decision === 'entra' ? 'entra' : 'pasa'}</span>`);
  if (J.fase === 'cambio' || J.fase === 'jugar') { if (p.cambio) t.push(`<span class="etq">cambió ${p.cambio.n}${p.cambio.muestra ? ' + muestra' : ''}</span>`); }
  if (J.fase === 'jugar' && p.entra) t.push(`<span class="etq">${p.bazas} baza${p.bazas === 1 ? '' : 's'}</span>`);
  return t.join(' ');
}
function pintar() {
  const n = J.jug.length, turno = J.turno, enJuego = J.fase === 'decidir' || J.fase === 'cambio' || J.fase === 'jugar';
  const gana = pausaBaza ? J.ultimaBaza.gana : null;
  $('titMano').textContent = `Mano ${J.manoN}`;
  $('plato').textContent = J.plato;
  // rivales
  let h = '';
  for (let i = 1; i < n; i++) {
    const p = J.jug[i], c = cartaEnMesa(i);
    const fuera = (J.fase === 'cambio' || J.fase === 'jugar') && !p.entra;
    h += `<div class="rival ${enJuego && turno === i && !pausaBaza ? 'turno' : ''} ${fuera ? 'fuera' : ''}">
      <div class="rnom">${EMO_NIV[p.nivel] || ''} ${p.nombre}</div><div class="rfi">🪙 ${p.fichas}</div>${etiquetas(i)}
      <div class="rcarta">${c ? `<img src="${imgCarta(c.c)}" alt="" class="${gana === i ? 'ganabaza' : ''}">` : ''}</div></div>`;
  }
  $('rivales').innerHTML = h;
  // muestra y tu carta en la mesa
  $('muestra').className = 'muestra' + (J.muestraCogida ? ' cogida' : '');
  $('muestra').innerHTML = `<img src="${imgCarta(J.muestra)}" alt="">Triunfo: <b>${PALO_TXT[J.triunfo]}</b>`;
  const mia = cartaEnMesa(0);
  $('miBaza').innerHTML = J.jug[0].entra && J.fase === 'jugar' || mia ? (mia ? `<img src="${imgCarta(mia.c)}" alt="" class="${gana === 0 ? 'ganabaza' : ''}">` : '<div class="vacio"></div>') + '<div style="font-size:14px">tu carta</div>' : '';
  // tú
  const yo = J.jug[0];
  $('yo').classList.toggle('turno', enJuego && turno === 0 && !pausaBaza);
  $('yoNom').textContent = yo.nombre;
  $('yoInfo').innerHTML = `🪙 ${yo.fichas} ${etiquetas(0)}`;
  const jugando = J.fase === 'jugar' && turno === 0 && !pausaBaza;
  const leg = jugando ? new Set(legalesJ(0).map(c => c.id)) : null;
  const orden = yo.mano.slice().sort((a, b) => (a.s === J.triunfo) - (b.s === J.triunfo) || a.s - b.s || fuerzaJ(b) - fuerzaJ(a));
  $('mano').className = 'mano' + (jugando ? ' jugando' : '');
  $('mano').innerHTML = orden.map(c => `<div class="carta ${marcadas.has(c.id) ? 'marcada' : ''} ${leg && leg.has(c.id) ? 'legal' : ''}" data-id="${c.id}"><img src="${imgCarta(c)}" alt="${nombreCartaJ(c)}" draggable="false"></div>`).join('');
  $('yo').style.opacity = (J.fase === 'cambio' || J.fase === 'jugar') && !yo.entra ? .55 : 1;
  pintarMensaje();
}

function pintarMensaje() {
  const t = J.turno, quien = J.jug[t].nombre, yo = J.jug[0];
  let m = '', sub = '', bot = '';
  if (pausaBaza) {
    const g = J.ultimaBaza.gana;
    m = g === 0 ? '¡Baza para ti! 👏' : `Baza para ${J.jug[g].nombre}`;
  } else if (J.fase === 'decidir') {
    if (t === 0) {
      m = '¿Entras o pasas?';
      sub = J.dealer === 0 ? 'Repartes tú: si entras, podrás quedarte la muestra en el cambio.' : `Hay ${J.plato} en el plato. Si haces menos de 2 bazas, pagas ${J.plato}.`;
      bot = `<button class="si" data-a="entro">Entro</button><button class="no" data-a="paso">Paso</button>`;
    } else m = `${quien} está pensando…`;
  } else if (J.fase === 'cambio') {
    if (t === 0) {
      const max = maxCambio();
      m = marcadas.size ? `Cambias ${marcadas.size} carta${marcadas.size > 1 ? 's' : ''}` : 'Toca las cartas que quieras cambiar';
      sub = `Hasta ${max}.` + (cogerMuestra ? ' Te quedas la muestra en lugar de una de ellas.' : '');
      if (J.dealer === 0 && !J.muestraCogida) bot += `<button data-a="muestra" class="${cogerMuestra ? 'si' : ''}">${cogerMuestra ? '✓ Me quedo la muestra' : 'Quedarme la muestra'}</button>`;
      bot += `<button class="si" data-a="cambiar">${marcadas.size ? 'Cambiar' : 'No cambio'}</button>`;
    } else m = `${quien} cambia cartas…`;
    if (!yo.entra) sub = 'Has pasado: miras cómo juegan.';
  } else if (J.fase === 'jugar') {
    if (t === 0) { m = J.baza.length ? 'Te toca: echa una carta' : 'Sales tú'; sub = J.baza.length ? 'Las que puedes echar están levantadas.' : ''; }
    else m = `Juega ${quien}…`;
    if (!yo.entra) sub = 'Has pasado: miras cómo juegan.';
  }
  $('msj').innerHTML = m + (sub ? `<small>${sub}</small>` : '');
  $('botones').innerHTML = bot;
  $('botones').classList.toggle('oculto', !bot);
}

/* ---------- Final de mano ---------- */
function abrirVelo(html) { $('veloIn').innerHTML = html; $('velo').classList.remove('oculto'); }
function cerrarVelo() { $('velo').classList.add('oculto'); }
$('velo').onclick = e => { if (e.target.closest('[data-a="seguir"]')) arrancarMano(); };

function verNadie() {
  guardarPartida();
  abrirVelo(`<h2>Nadie entra 🤷</h2><p style="text-align:center">Todos ponen otra ficha.<br>El plato sube a <b style="color:var(--oro);font-size:24px">${J.plato}</b>.</p>
    <button class="si grande" data-a="seguir">Repartir otra vez</button>`);
}
function verResultado() {
  guardarPartida();
  const r = J.resultado, nom = i => i === 0 ? 'Tú' : J.jug[i].nombre;
  let tit, txt = '';
  if (r.tipo === 'solo') { tit = r.ganador === 0 ? '¡Te llevas el plato! 🎉' : `${J.jug[r.ganador].nombre} se lleva el plato`; txt = `Solo ${r.ganador === 0 ? 'has entrado tú' : 'ha entrado ' + J.jug[r.ganador].nombre}: cobra ${r.cobra} sin jugar.`; }
  else {
    tit = r.ganador === null ? 'Empate: el plato se queda' : r.ganador === 0 ? `¡Ganas ${r.cobra}! 🎉` : `${J.jug[r.ganador].nombre} gana ${r.cobra}`;
    txt = '<ul class="res">' + Object.entries(r.bazas).map(([i, b]) => `<li><span>${nom(+i)}</span><span>${b} baza${b == 1 ? '' : 's'}${r.julepes.includes(+i) ? ` · <span class="menos">julepe, paga ${r.paga}</span>` : ''}</span></li>`).join('') + '</ul>';
  }
  const fichas = '<ul class="res">' + J.jug.map((p, i) => { const d = p.fichas - fichasAntes[i]; return `<li><span>${nom(i)}</span><span>🪙 ${p.fichas} <span class="${d > 0 ? 'mas' : d < 0 ? 'menos' : ''}">${d > 0 ? '+' : ''}${d}</span></span></li>`; }).join('') + '</ul>';
  abrirVelo(`<h2>${tit}</h2>${txt}<p style="margin:12px 0 4px;font-weight:700">Fichas (en el plato quedan ${J.plato})</p>${fichas}
    <button class="si grande" data-a="seguir">Siguiente mano</button>`);
}

pintarInicio();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
