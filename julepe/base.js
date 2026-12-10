// Julepe · lo básico de la pantalla, como en Mi Chinchorro: guardar, dibujar cartas, pantallas y quién eres.
// Comparte con Mi Chinchorro tu perfil y tus gustos (clave mc-ajustes2: nombre, avatar, foto de Google, naipes,
// tapete, dibujo, reverso, sonido, vibración, velocidad, comentarios y radio). Lo propio del julepe va en mn-julepe-pref.
'use strict';
const RAIZ = '../';
const LETRA = ['o', 'c', 'e', 'b'];
const PALOS = ['oros', 'copas', 'espadas', 'bastos'];
const nombreCarta = c => nombreCartaJ(c);
const $ = id => document.getElementById(id);
const LS = {
  p: window.__lsp || '',
  get(k, d) { try { const v = localStorage.getItem(this.p + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(this.p + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(this.p + k); } catch (e) { } }
};
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Gustos compartidos con Mi Chinchorro (mismos valores por defecto que allí)
const DEF = { sonido: 1, sonidoTipo: 'real', vibrar: true, tapete: 'verde', dibujo: 'A', reverso: 'rojo', naipes: 'grabado', indices: true,
  velocidad: 1, charla: 2, genero: '', nombre: '', avatar: null, perfilHecho: false, rivales: ['Matilde', 'Elvira', 'Pepita'] };
let PREF = Object.assign({}, DEF, LS.get('mc-ajustes2', {}));
// La baraja «Clásica» es ahora la propia de Mi Chinchorro (naipes-grabado, 09/12/2026); la antigua «clasicas» pasa a ella
if (PREF.naipes === 'clasicas') PREF.naipes = 'grabado';
// guarda sin pisar lo que Mi Chinchorro haya cambiado mientras tanto (solo se escriben las claves que toca el julepe)
const CLAVES_COMUNES = Object.keys(DEF).concat(['fotoGoogle', 'radio']);
function guardarPref() {
  const ahora = LS.get('mc-ajustes2', {});
  for (const k of CLAVES_COMUNES) if (PREF[k] !== undefined && k !== 'rivales') ahora[k] = PREF[k];
  LS.set('mc-ajustes2', ahora);
}
// Lo propio del julepe
const DEF_J = { jugadores: 4, nivel: 1, nivelDe: {}, rivales: null, fichas: 20, reloj: 0 };
let JP = Object.assign({}, DEF_J, LS.get('mn-julepe-pref', {}));
if (JP.n && !LS.get('mn-julepe-pref', {}).jugadores) { JP.jugadores = JP.n; delete JP.n; }   // de la primera versión
const guardarJP = () => LS.set('mn-julepe-pref', JP);

/* ---------- Dibujar cartas (igual que en Mi Chinchorro) ---------- */
function htmlCarta(c, extra = '') {
  if (!c) return '<div class="vacio"></div>';
  const p = PALOS[c.s], fig = { 10: 'SOTA', 11: 'CABALLO', 12: 'REY' }[c.r], rr = String(c.r).padStart(2, '0');
  const ind = PREF.indices ? `<span class="indice">${c.r}</span>` : '';
  if (PREF.naipes === 'castellana')
    return `<div class="carta foto c-${p} ${extra}" data-id="${c.id}" aria-label="${nombreCarta(c)}"><img src="${RAIZ}naipes-castellana/${rr}${LETRA[c.s]}.svg" alt="" draggable="false">${ind}</div>`;
  if (PREF.naipes === 'clasicas' || PREF.naipes === 'grabado')
    return `<div class="carta foto c-${p} ${extra}" data-id="${c.id}" aria-label="${nombreCarta(c)}"><img src="${RAIZ}naipes-grabado/${rr}${LETRA[c.s]}.webp" alt="" draggable="false">${ind}</div>`;
  return `<div class="carta c-${p} ${fig ? 'fig' : ''} ${extra}" data-id="${c.id}" aria-label="${nombreCarta(c)}">
    <span class="esq">${c.r}</span><svg class="palo"><use href="#p-${p}"/></svg>${fig ? `<span class="figtxt">${fig}</span>` : ''}</div>`;
}
const dorsoHTML = '<div class="carta dorso"></div>';

/* ---------- Pantallas ---------- */
function ir(id) {
  for (const s of document.querySelectorAll('section')) s.classList.toggle('oculto', s.id !== id);
  window.scrollTo(0, 0);
  if (id === 'inicio') pintarInicio();
  if (id === 'ajustes') pintarAjustes();
}
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(b.dataset.ir));

/* ---------- Quién eres (si aún no lo has dicho en Mi Chinchorro) ---------- */
function pedirPerfil() {
  ventana(`<h2>¡Hola! 👋</h2>
    <div class="sub">¿Quién eres? Toca tu personaje…</div>
    <div class="soy">${NOMBRES_P.map(n => `<button class="soybtn" data-soy="${n}"><span class="avatar">${avatarSVG(n)}</span>${n}</button>`).join('')}</div>
    <div class="sub" style="margin-top:14px">…o escribe tu nombre</div>
    <input id="perfNombre" value="${esc(PERSONAJES[(PREF.nombre || '').trim()] ? '' : PREF.nombre || '')}" placeholder="Tu nombre" style="width:100%;padding:14px;border-radius:12px;border:0;font-size:20px;margin-bottom:10px">`,
    [{ t: '¡A jugar!', f: () => {
      PREF.nombre = ($('perfNombre').value || '').trim() || 'Yo';
      if (!PREF.avatar || PERSONAJES[PREF.avatar]) PREF.avatar = PREF.fotoGoogle ? 'google' : `letra:${PREF.nombre[0].toUpperCase()}:#e07a3a`;
      PREF.perfilHecho = true; guardarPref(); pintarInicio();
    } }]);
  document.querySelectorAll('.soybtn').forEach(b => b.onclick = () => {
    const n = b.dataset.soy;
    PREF.nombre = n; PREF.avatar = n; PREF.perfilHecho = true; guardarPref();
    $('velo').classList.add('oculto'); pintarInicio(); aviso(`¡Hola, ${n}! 😊`);
  });
}

/* ---------- Inicio ---------- */
function pintarInicio() {
  if (!PREF.perfilHecho) setTimeout(pedirPerfil, 300);
  $('miAvInicio').innerHTML = PREF.perfilHecho ? avatarSVG(miAvatar()) : '';
  const p = LS.get('mn-julepe-partida', null);
  $('fichasIni').textContent = p ? p.fichas[0] : JP.fichas;
  const e = typeof estCuentaJ === 'function' ? estCuentaJ() : LS.get('mn-julepe-estad', null);
  $('estadIni').textContent = e && e.manos ? `Manos: ${e.manos} · Platos ganados: ${e.platos} · Julepes: ${e.julepes}` : '';
  const rm = JP.reloj;
  $('rapidaIni').textContent = rm ? `⏱️ Partida rápida: ${rm === 'ajedrez' ? '♟️ ajedrez' : rm + ' s por turno'}` : '';
  $('bContinuar').classList.toggle('oculto', !p);
  if (p) $('bContinuar').textContent = `▶ Seguir la partida (mano ${p.manoN + 1})`;
  $('abanico').innerHTML = [{ s: 0, r: 1 }, { s: 1, r: 3 }, { s: 2, r: 12 }, { s: 3, r: 1 }].map((c, k) => htmlCarta(Object.assign({ id: 'a' + k }, c))).join('');
  [...$('abanico').children].forEach((el, k) => el.style.transform = `rotate(${(k - 1.5) * 9}deg) translateY(${Math.abs(k - 1.5) * 6}px)`);
}
