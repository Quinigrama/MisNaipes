// Julepe · la mesa: rivales con los personajes de Mi Chinchorro, cartas que vuelan, sonidos, voces y comentarios.
// Las reglas están en reglas.js y la forma de jugar de las rivales en bots.js. Tú eres siempre la jugadora 0;
// las demás van en orden de juego (la 1 juega justo después de ti).
'use strict';
usarAzarFuerte();

const CLAVE_PARTIDA = 'mn-julepe-partida', CLAVE_ESTAD = 'mn-julepe-estad';
let reloj = null;             // temporizador de la jugada de la máquina
let ocupado = false;          // hay una animación en marcha: no se acepta otro toque
let marcadas = new Set();     // cartas que vas a cambiar
let cogerMuestra = false;
let pausaBaza = false;        // enseñando la baza recién terminada
let llegando = null;          // id de la carta que va volando a la mesa (se pinta oculta)
let nuevas = new Set();       // cartas que te han llegado en el cambio
let fichasAntes = null, ultimaFase = null, eraMiTurno = false, enPartida = false;

// en partida rápida (⏱️) las rivales juegan «relámpago»
const VEL = () => [1.45, 1, 0.6][PREF.velocidad ?? 1] * (relampago() ? 0.45 : 1);
const VUELO = () => [720, 520, 330][PREF.velocidad ?? 1] * (relampago() ? 0.6 : 1);
const espera = ms => new Promise(r => setTimeout(r, ms));
const avatarDe = i => i === 0 ? miAvatar() : J.jug[i].avatar ? avatarSeguro(J.jug[i].avatar) : (PERSONAJES[J.jug[i].nombre] ? J.jug[i].nombre : `letra:${J.jug[i].nombre[0]}:#3b6fd1`);
const sitio = i => i === 0 ? $('yoAv') : document.querySelector(`.rival[data-i="${i}"] .avatar`);

/* ---------- Cartas que vuelan (como en Mi Chinchorro) ---------- */
function volar(desde, hasta, html, ms) {
  sonar('carta');
  return new Promise(res => {
    if (!desde || !hasta || document.hidden) return res();
    const a = desde.getBoundingClientRect ? desde.getBoundingClientRect() : desde;
    const b = hasta.getBoundingClientRect ? hasta.getBoundingClientRect() : hasta;
    if (!a.width || !b.width) return res();
    const w = 64, h = 96;
    const tam = r => Math.max(0.35, Math.min(1.3, Math.min(r.width / w, r.height / h)));
    const e0 = tam(a), e1 = tam(b);
    const el = document.createElement('div');
    el.className = 'vuelo'; el.innerHTML = html;
    Object.assign(el.style, { left: (a.left + a.width / 2 - w / 2) + 'px', top: (a.top + a.height / 2 - h / 2) + 'px', width: w + 'px' });
    document.body.appendChild(el);
    const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
    const an = el.animate([
      { transform: `translate(0,0) scale(${e0}) rotate(0deg)` },
      { transform: `translate(${dx / 2}px,${dy / 2 - 24}px) scale(${Math.max(e0, e1) + 0.08}) rotate(${dx > 0 ? 8 : -8}deg)`, offset: 0.5 },
      { transform: `translate(${dx}px,${dy}px) scale(${e1}) rotate(0deg)` }
    ], { duration: ms, easing: 'ease-in-out' });
    const fin = () => { el.remove(); res(); };
    an.onfinish = fin; an.oncancel = fin;
  });
}

/* ---------- Lo que dicen los personajes ---------- */
const FRASES = {
  entra: ['Entro', 'Yo entro', 'Voy', 'Me la juego', 'Venga, entro', 'Aquí estoy yo'],
  pasa: ['Paso', 'Yo paso', 'Con esto no voy', 'Paso, paso', 'Esta vez no', 'Me retiro'],
  muestra: ['Me quedo la muestra', 'La muestra para mí'],
  plato: ['¡Para mí el plato!', '¡Plato! 😄', 'Esto es mío', '¡Qué bien me ha salido!', 'A la buchaca'],
  solo: ['Pues me lo llevo sin jugar', 'Gracias por el plato 😄', '¿Nadie? Para mí'],
  julepe: ['¡Ay, julepe!', 'Vaya julepe…', 'Pago, qué remedio', '¡Qué mala suerte!', 'Me han dado julepe 😩'],
  tuJulepe: ['¡Julepe! 😜', 'Te ha tocado pagar', 'Ese julepe duele, ¿eh?', 'Otra vez será'],
  nadie: ['Otra vez a poner…', '¡Qué miedosos estamos!', 'Pues a repartir otra vez'],
  baza: ['¡Mía!', 'Esta baza para mí', 'Toma ya', '¡Arrastro!']
};
const azar = l => l[Math.floor(Math.random() * l.length)];
function bocadillo(i, f) {
  const caja = document.querySelector(`.rival[data-i="${i}"]`); if (!caja) return;
  document.querySelectorAll(`.bocadillo[data-i="${i}"]`).forEach(b => b.remove());
  const b = document.createElement('div');
  b.className = 'bocadillo'; b.dataset.i = i; b.textContent = f;
  hablar(J.jug[i].nombre, f);
  document.body.appendChild(b);
  const r = caja.getBoundingClientRect(), bw = b.offsetWidth, cx = r.left + r.width / 2;
  const left = Math.max(8, Math.min(window.innerWidth - bw - 8, cx - bw / 2));
  b.style.left = left + 'px'; b.style.top = (r.bottom + 8) + 'px'; b.style.setProperty('--fl', (cx - left) + 'px');
  setTimeout(() => b.classList.add('fuera'), 2300 * VEL());
  setTimeout(() => b.remove(), 2700 * VEL());
}
// importancia: 1 = se dice también con «Pocos»; 2 = solo con «Muchos»
function decir(i, tipo, importancia = 2) {
  if (i === 0 || !(PREF.charla >= importancia) || !J.jug[i]) return;
  const f = azar(FRASES[tipo]);
  bocadillo(i, f); dichoOnline(i, f);   // en una mesa online, los demás móviles también lo ven
}

/* ---------- Empezar, seguir y salir ---------- */
$('bJugar').onclick = () => {
  if (LS.get(CLAVE_PARTIDA, null)) return ventana('<h2>¿Partida nueva?</h2><div class="sub">La partida guardada se pierde y todos empiezan con ' + JP.fichas + ' fichas.</div>',
    [{ t: '🂠 Sí, partida nueva', f: nuevaPartida }, { t: 'No', clase: 'no' }]);
  nuevaPartida();
};
function nuevaPartida() {
  if (!PREF.perfilHecho) return pedirPerfil();
  const riv = rivalesJulepe();
  nuevaPartidaJ({ nombres: [PREF.nombre || 'Yo', ...riv], humanos: [true, ...riv.map(() => false)], niveles: [1, ...riv.map(nivelRival)], puesta: 1, fichas: JP.fichas });
  fichasAntes = null; ultimaFase = null;
  arrancarMano();
}
$('bContinuar').onclick = () => {
  const p = LS.get(CLAVE_PARTIDA, null); if (!p) return;
  nuevaPartidaJ({ nombres: p.nombres, humanos: p.nombres.map((_, i) => i === 0), niveles: p.niveles, puesta: p.puesta, fichas: 0 });
  J.jug[0].nombre = PREF.nombre || p.nombres[0];
  p.fichas.forEach((f, i) => J.jug[i].fichas = f);
  J.plato = p.plato; J.dealer = p.dealer; J.manoN = p.manoN;
  fichasAntes = null; ultimaFase = null;
  arrancarMano();
};
$('bMenu').onclick = () => location.href = '../';
$('bSalir').onclick = () => {
  if (ONLINE && ONLINE.empezada) return salirMesaOnline();
  const salir = () => { clearTimeout(reloj); relojParar(false); enPartida = false; ocupado = false; document.querySelectorAll('.bocadillo,.vuelo').forEach(e => e.remove()); ir('inicio'); };
  if (J.fase === 'fin' || J.fase === 'nadie') return salir();
  ventana('<h2>¿Salir de la mesa?</h2><div class="sub">La mano a medias no cuenta: la partida sigue donde acabó la mano anterior.</div>',
    [{ t: 'Salir', f: salir }, { t: 'Seguir jugando', clase: 'no' }]);
};
function guardarPartida() {
  if (ONLINE) return guardarNubeMesa();            // las mesas online se guardan en la nube (online.js)
  LS.set(CLAVE_PARTIDA, { nombres: J.jug.map(p => p.nombre), niveles: J.jug.map(p => p.nivel), puesta: J.puesta, fichas: J.jug.map(p => p.fichas), plato: J.plato, dealer: J.dealer, manoN: J.manoN });
}

/* ---------- Bucle de juego ---------- */
async function arrancarMano() {
  clearTimeout(reloj); $('velo').classList.add('oculto');
  if (ultimaFase !== 'nadie' || !fichasAntes) fichasAntes = J.jug.map(p => p.fichas);
  marcadas.clear(); nuevas.clear(); cogerMuestra = false; pausaBaza = false; llegando = null;
  if (esAnfitrion()) sillasNuevas();
  repartirJ(); relojNuevaMano();
  enPartida = true; ir('juego');
  ocupado = true; pintar();
  // barajar y repartir: una carta boca abajo vuela a cada sitio
  sonar('mezcla'); await espera(600); sonar('cuadrar'); await espera(200);
  const mazo = $('jMuestra');
  for (let k = 1; k <= J.jug.length; k++) { const i = (J.dealer + k) % J.jug.length; volar(mazo, sitio(i), dorsoHTML, VUELO() * 0.7); await espera(90); }
  await espera(VUELO() * 0.7);
  ocupado = false; paso();
}

function paso() {
  if (esInvitado()) return pasoInvitado();
  if (!enPartida) return;
  pintar();
  ultimaFase = J.fase;
  if (J.fase === 'nadie') return verNadie();
  if (J.fase === 'fin') return verResultado();
  const t = J.turno, mio = J.jug[t].humano;
  if (mio && !eraMiTurno) { vibrar('turno'); relojEmpezar(); }
  eraMiTurno = mio;
  if (mio) return;                                         // te toca: esperar a que toques
  if (J.jug[t].remoto) return esperarRemoto(t);            // le toca a alguien de otro móvil (mesa online)
  const miraSolo = !J.jug[0].entra && J.fase !== 'decidir';
  const ms = (J.fase === 'jugar' ? (miraSolo ? 520 : 780) : 700) * VEL();
  reloj = setTimeout(() => jugadaMaquina(t), ms);
}

async function jugadaMaquina(t) {
  if (!enPartida) return;
  ocupado = true;
  try {
    if (J.fase === 'decidir') {
      const e = botDecide(t); decidirJ(t, e);
      decir(t, e ? 'entra' : 'pasa', 2);
    } else if (J.fase === 'cambio') {
      const r = botCambia(t); cambiarJ(t, r.ids, r.muestra);
      if (r.muestra) decir(t, 'muestra', 2);
      pintar();
      if (r.ids.length) { await volar(sitio(t), $('jMuestra'), dorsoHTML, VUELO() * 0.8); await volar($('jMuestra'), sitio(t), dorsoHTML, VUELO() * 0.8); }
    } else if (J.fase === 'jugar') {
      const c = botJuega(t), desde = sitio(t).getBoundingClientRect();
      const r = jugarCartaJ(t, c.id);
      await animarJugada(desde, c, r);
    }
  } finally { ocupado = false; }
  paso();
}

// la carta vuela desde donde estaba hasta su sitio en la mesa; si se cierra la baza, se enseña y se la lleva quien gana
async function animarJugada(desde, c, r) {
  const cierra = r && r.baza !== undefined;
  pausaBaza = cierra; llegando = c.id; pintar();
  const dest = document.querySelector('.jjugada.nueva');
  await volar(desde, dest, htmlCarta(c), VUELO());
  llegando = null; pintar();
  if (!cierra) return;
  const g = J.ultimaBaza.gana;
  await espera(650 * VEL());
  if (J.jug[g].bazas === 3 || (g !== 0 && Math.random() < 0.25)) decir(g, 'baza', 2);
  await espera(550 * VEL());
  const cartas = [...document.querySelectorAll('.jjugada')], hasta = sitio(g);
  cartas.forEach(e => e.style.visibility = 'hidden');
  await Promise.all(cartas.map((e, k) => espera(k * 50).then(() => volar(e.querySelector('.carta'), hasta, dorsoHTML, VUELO() * 0.7))));
  pausaBaza = false;
}

/* ---------- Lo que haces tú ---------- */
$('mano').onclick = async e => {
  const el = e.target.closest('.carta'); if (!el || ocupado || !enPartida) return;
  const id = +el.dataset.id;
  if (J.fase === 'cambio' && J.turno === 0) {
    if (marcadas.has(id)) marcadas.delete(id);
    else if (marcadas.size < maxCambio()) { marcadas.add(id); sonar('carta'); }
    else aviso(`Como mucho ${maxCambio()}`);
    if (!marcadas.size) cogerMuestra = false;
    pintar();
  } else if (J.fase === 'jugar' && J.turno === 0) {
    if (!legalesJ(0).some(c => c.id === id)) return aviso(J.baza.length ? 'Esa no puede ser: hay que asistir o fallar' : 'Esa no puede ser');
    if (esInvitado()) return enviarAccion({ tipo: 'jugar', id });
    const c = J.jug[0].mano.find(x => x.id === id), desde = el.getBoundingClientRect();
    ocupado = true; eraMiTurno = false; relojParar();
    try { const r = jugarCartaJ(0, id); nuevas.clear(); await animarJugada(desde, c, r); } finally { ocupado = false; }
    paso();
  }
};
const maxCambio = () => Math.min(5, J.mazo.length + (cogerMuestra ? 1 : 0));

$('botones').onclick = async e => {
  const b = e.target.closest('button'); if (!b || ocupado) return;
  const a = b.dataset.a;
  if (esInvitado() && (a === 'entro' || a === 'paso')) return enviarAccion({ tipo: 'decidir', entra: a === 'entro' });
  if (esInvitado() && a === 'cambiar') { const ids = [...marcadas], m = cogerMuestra; marcadas.clear(); cogerMuestra = false; return enviarAccion({ tipo: 'cambiar', ids, muestra: m }); }
  if (a === 'entro' || a === 'paso') { eraMiTurno = false; relojParar(); decidirJ(0, a === 'entro'); paso(); }
  else if (a === 'muestra') {
    cogerMuestra = !cogerMuestra;
    if (cogerMuestra && !marcadas.size) {   // hay que soltar una: se marca la peor (puedes cambiarla)
      const m = J.jug[0].mano.slice().sort((x, y) => (x.s === J.triunfo) - (y.s === J.triunfo) || fuerzaJ(x) - fuerzaJ(y))[0];
      marcadas.add(m.id);
    }
    pintar();
  } else if (a === 'cambiar') {
    const antes = new Set(J.jug[0].mano.map(c => c.id)), n = marcadas.size;
    eraMiTurno = false; ocupado = true; relojParar();
    try {
      cambiarJ(0, [...marcadas], cogerMuestra); marcadas.clear(); cogerMuestra = false;
      nuevas = new Set(J.jug[0].mano.filter(c => !antes.has(c.id)).map(c => c.id));
      if (n) { pintar(); await volar($('jMuestra'), $('mano'), dorsoHTML, VUELO() * 0.8); }
    } finally { ocupado = false; }
    paso();
  }
};

/* ---------- Pintar la mesa ---------- */
const nivEmo = i => ['🟢', '🟡', '🔴', '🧠'][J.jug[i].nivel] || '';
function etiquetas(i) {
  const p = J.jug[i], t = [];
  if (i === J.dealer) t.push('<span class="etq reparte">reparte</span>');
  if (p.decision) t.push(`<span class="etq ${p.decision}">${p.decision === 'entra' ? 'entra' : 'pasa'}</span>`);
  if (p.cambio && J.fase !== 'jugar') t.push(`<span class="etq">cambió ${p.cambio.n}${p.cambio.muestra ? ' + muestra' : ''}</span>`);
  if (J.fase === 'jugar' && p.entra) t.push(`<span class="etq bazas">${p.bazas} baza${p.bazas === 1 ? '' : 's'}</span>`);
  return t.join('');
}
function pintar() {
  const n = J.jug.length, turno = J.turno, enJuego = ['decidir', 'cambio', 'jugar'].includes(J.fase);
  $('infoMano').innerHTML = `Mano ${J.manoN}<br><small>${n} jugadores</small>`;
  $('plato').textContent = J.plato;
  // rivales
  let h = '';
  for (let i = 1; i < n; i++) {
    const p = J.jug[i], fuera = (J.fase === 'cambio' || J.fase === 'jugar') && !p.entra;
    h += `<div class="rival ${enJuego && turno === i && !pausaBaza ? 'turno' : ''} ${fuera ? 'fuera' : ''}" data-i="${i}">
      <div class="rcab"><span class="avatar">${avatarSVG(avatarDe(i))}</span><div class="rtxt"><div class="nom">${esc(p.nombre)}</div><div class="pts">${nivEmo(i)}${p.fichas} 🪙</div></div></div>
      <div class="jetq">${etiquetas(i)}</div></div>`;
  }
  $('rivales').innerHTML = h;
  $('rivales').classList.toggle('muchos', n > 4);
  // muestra y mazo
  $('jMuestra').className = 'jmuestra' + (J.muestraCogida ? ' cogida' : '');
  $('jMuestra').innerHTML = htmlCarta(J.muestra, 'muestraC') + (J.mazo.length ? '<div class="carta dorso mazoC"></div>' : '')
    + `<small>Triunfo:<br>${PALOS[J.triunfo]}</small>`;
  // la baza en la mesa
  const baza = pausaBaza ? J.ultimaBaza.cartas : J.baza, gana = pausaBaza && llegando === null ? J.ultimaBaza.gana : null;
  $('jBaza').innerHTML = baza.map(x => `<div class="jjugada ${x.c.id === llegando ? 'nueva' : ''} ${gana === x.i ? 'gana' : ''}"><span class="avatar">${avatarSVG(avatarDe(x.i))}</span>${htmlCarta(x.c)}</div>`).join('');
  // tú
  const yo = J.jug[0];
  $('yo').classList.toggle('turno', enJuego && turno === 0 && !pausaBaza);
  $('yoAv').innerHTML = avatarSVG(avatarDe(0));
  $('yoNom').textContent = yo.nombre;
  $('yoInfo').innerHTML = `🪙 ${yo.fichas} ${etiquetas(0)}`;
  const jugando = J.fase === 'jugar' && turno === 0 && !pausaBaza && !ocupado;
  const leg = jugando ? new Set(legalesJ(0).map(c => c.id)) : null;
  const orden = yo.mano.slice().sort((a, b) => (a.s === J.triunfo) - (b.s === J.triunfo) || a.s - b.s || fuerzaJ(b) - fuerzaJ(a));
  $('mano').className = 'mano' + (jugando ? ' jugando' : '') + ((J.fase === 'cambio' || J.fase === 'jugar') && !yo.entra ? ' apagada' : '');
  $('mano').innerHTML = orden.map(c => htmlCarta(c, `${marcadas.has(c.id) ? 'marcada' : ''} ${leg && leg.has(c.id) ? 'legal' : ''} ${nuevas.has(c.id) ? 'nueva' : ''}`)).join('');
  pintarMensaje();
  if (esAnfitrion()) pubOnline();
}

function pintarMensaje() {
  const t = J.turno, quien = esc(J.jug[t].nombre), yo = J.jug[0];
  let m = '', bot = '';
  if (pausaBaza && llegando === null) {
    const g = J.ultimaBaza.gana;
    m = g === 0 ? '¡Baza para ti! 👏' : `Baza para ${esc(J.jug[g].nombre)}`;
  } else if (J.fase === 'decidir') {
    if (t === 0) {
      m = J.dealer === 0 ? '¿Entras? Repartes tú: podrás quedarte la muestra' : `¿Entras o pasas? Si haces menos de 2 bazas, pagas ${J.plato}`;
      bot = `<button class="si" data-a="entro">Entro</button><button data-a="paso">Paso</button>`;
    } else m = `${quien} está pensando…`;
  } else if (J.fase === 'cambio') {
    if (t === 0) {
      m = marcadas.size ? `Cambias ${marcadas.size} carta${marcadas.size > 1 ? 's' : ''}${cogerMuestra ? ' y te quedas la muestra' : ''}` : `Toca las cartas que quieras cambiar (hasta ${maxCambio()})`;
      if (J.dealer === 0 && !J.muestraCogida) bot += `<button data-a="muestra" class="${cogerMuestra ? 'si' : ''}">${cogerMuestra ? '✓ Muestra' : 'Coger muestra'}</button>`;
      bot += `<button class="si" data-a="cambiar">${marcadas.size ? 'Cambiar' : 'No cambio'}</button>`;
    } else m = yo.entra ? `${quien} cambia cartas…` : `Has pasado: ${quien} cambia cartas…`;
  } else if (J.fase === 'jugar') {
    if (t === 0) m = J.baza.length ? 'Te toca: echa una de las cartas levantadas' : 'Sales tú: echa la carta que quieras';
    else m = yo.entra ? `Juega ${quien}…` : `Has pasado: juega ${quien}…`;
  }
  $('mensaje').innerHTML = m;
  $('mensaje').classList.toggle('tuyo', ['decidir', 'cambio', 'jugar'].includes(J.fase) && t === 0 && !pausaBaza);
  $('botones').innerHTML = bot;
  $('botones').classList.toggle('oculto', !bot);
}

/* ---------- Final de mano ---------- */
// las estadísticas se apuntan en estad.js
const apuntarEstad = r => anotarManoJ(r, fichasAntes);
function verNadie() {
  relojParar(false); guardarPartida(); enPartida = false; anotarNadieJ();
  decir(1 + Math.floor(Math.random() * (J.jug.length - 1)), 'nadie', 1);
  ventana(`<h2>Nadie entra 🤷</h2><div class="sub" style="text-align:center">Todos ponen otra ficha.<br>El plato sube a <b style="color:var(--oro);font-size:26px">${J.plato}</b></div>`,
    [{ t: '🂠 Repartir otra vez', f: arrancarMano }].concat(ONLINE ? [{ t: '⏸ Pausar la mesa', clase: 'no', f: pausarMesa }] : []));
}
function verResultado() {
  relojParar(false); guardarPartida(); enPartida = false;
  const r = J.resultado, nom = i => i === 0 ? 'Tú' : esc(J.jug[i].nombre);
  apuntarEstad(r);
  let tit, txt = '';
  if (r.tipo === 'solo') {
    tit = r.ganador === 0 ? '¡Te llevas el plato! 🎉' : `${nom(r.ganador)} se lleva el plato`;
    txt = `<div class="sub">Solo ${r.ganador === 0 ? 'has entrado tú' : 'ha entrado ' + nom(r.ganador)}: cobra ${r.cobra} sin jugar.</div>`;
    if (r.ganador === 0) sonar('chinchon'); else decir(r.ganador, 'solo', 1);
  } else {
    tit = r.ganador === null ? 'Empate: el plato se queda' : r.ganador === 0 ? `¡Ganas ${r.cobra} fichas! 🎉` : `${nom(r.ganador)} gana ${r.cobra}`;
    txt = '<ul class="res">' + Object.entries(r.bazas).map(([i, b]) => `<li><span class="avatar peq">${avatarSVG(avatarDe(+i))}</span><span class="n">${nom(+i)}</span><span>${b} baza${b == 1 ? '' : 's'}${r.julepes.includes(+i) ? ` · <span class="menos">julepe: paga ${r.paga}</span>` : ''}</span></li>`).join('') + '</ul>';
    if (r.ganador === 0) sonar('chinchon');
    else if (r.julepes.includes(0)) { sonar('raya'); const otro = r.ganador ?? 1; if (otro !== 0) decir(otro, 'tuJulepe', 1); }
    else if (r.ganador !== null) decir(r.ganador, 'plato', 1);
    const jb = r.julepes.find(i => i !== 0); if (jb !== undefined && r.ganador === 0) setTimeout(() => decir(jb, 'julepe', 2), 900);
  }
  const fichas = '<ul class="res">' + J.jug.map((p, i) => { const d = p.fichas - fichasAntes[i]; return `<li><span class="avatar peq">${avatarSVG(avatarDe(i))}</span><span class="n">${nom(i)}</span><span>🪙 ${p.fichas} <span class="${d > 0 ? 'mas' : d < 0 ? 'menos' : ''}">${d > 0 ? '+' : ''}${d}</span></span></li>`; }).join('') + '</ul>';
  setTimeout(() => ventana(`<h2>${tit}</h2>${txt}<div class="sub" style="text-align:left;margin-top:10px">Fichas · en el plato quedan <b>${J.plato}</b></div>${fichas}`,
    [{ t: '🂠 Siguiente mano', f: arrancarMano }, ONLINE ? { t: '⏸ Pausar la mesa', clase: 'no', f: pausarMesa } : { t: 'Salir al inicio', clase: 'no', f: () => ir('inicio') }]), 500 * VEL());
}

ir('inicio');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
