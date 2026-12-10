// Memoria de Naipes · lo básico: guardar, dibujar cartas, fotos, fichas, pantallas.
// Comparte con Mi Chinchorro y el julepe los gustos de aspecto (clave mc-ajustes2: tapete, dibujo, reverso, naipes, sonido…).
// Lo propio de este juego va en claves mn-memoria-*; las fotos, en IndexedDB (base «mn-memoria», almacén «fotos»).
'use strict';
const RAIZ = '../';
const LETRA = ['o', 'c', 'e', 'b'];
const PALOS = ['oros', 'copas', 'espadas', 'bastos'];
const PALOS_M = ['Oros', 'Copas', 'Espadas', 'Bastos'];
const EMO_PALO = ['🪙', '🏆', '⚔️', '🌳'];
const $ = id => document.getElementById(id);
const LS = {
  p: window.__lsp || '',
  get(k, d) { try { const v = localStorage.getItem(this.p + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(this.p + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(this.p + k); } catch (e) { } }
};
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const azar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Gustos compartidos con Mi Chinchorro (solo los de aspecto y sonido) ---------- */
const DEF = { sonido: 1, sonidoTipo: 'real', vibrar: true, tapete: 'verde', dibujo: 'A', reverso: 'rojo', naipes: 'grabado', indices: true };
let PREF = Object.assign({}, DEF, LS.get('mc-ajustes2', {}));
// La baraja «Clásica» es ahora la propia de Mi Chinchorro (naipes-grabado, 09/12/2026); la antigua «clasicas» pasa a ella
if (PREF.naipes === 'clasicas') PREF.naipes = 'grabado';
function guardarPref() {
  const ahora = LS.get('mc-ajustes2', {});
  for (const k of Object.keys(DEF)) if (PREF[k] !== undefined) ahora[k] = PREF[k];
  LS.set('mc-ajustes2', ahora);
}

/* ---------- Lo propio de Memoria de Naipes ---------- */
const DEF_M = {
  temas: { o: 'Personas ricas o de poder', c: 'Deportistas', e: 'Personajes históricos o militares', b: 'Naturaleza y animales' },
  fon: { 0: 'R', 1: 'T, D', 2: 'N, Ñ', 3: 'M', 4: 'C, K, Q', 5: 'L, LL', 6: 'S, Z', 7: 'F, J', 8: 'G, CH', 9: 'B, V, P' },
  baraja: 48, n: 10, seg: 5, ayuda: 0, modo: 'ordenar', sentido: 'mezcla'
};
let PM = Object.assign({}, DEF_M, LS.get('mn-memoria-pref', {}));
PM.temas = Object.assign({}, DEF_M.temas, PM.temas || {});
PM.fon = Object.assign({}, DEF_M.fon, PM.fon || {});
const guardarPM = () => LS.set('mn-memoria-pref', PM);

/* ---------- Las cartas ---------- */
// id = número con dos cifras + letra del palo: «02c» = dos de copas (igual que los archivos de ../naipes/)
const NUM = ['', 'As', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Sota', 'Caballo', 'Rey'];
const carta = id => ({ id, r: +id.slice(0, 2), s: LETRA.indexOf(id[2]) });
const idDe = (r, s) => String(r).padStart(2, '0') + LETRA[s];
const nombreCarta = id => { const c = carta(id); return `${NUM[c.r]} de ${PALOS[c.s]}`; };
const RANGOS = () => PM.baraja === 40 ? [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const BARAJA = () => { const b = []; for (let s = 0; s < 4; s++) for (const r of RANGOS()) b.push(idDe(r, s)); return b; };

function htmlCarta(id, extra = '') {
  if (!id) return '<div class="vacio"></div>';
  const c = carta(id), p = PALOS[c.s], fig = { 10: 'SOTA', 11: 'CABALLO', 12: 'REY' }[c.r], rr = id.slice(0, 2);
  const ind = PREF.indices ? `<span class="indice">${c.r}</span>` : '';
  const lab = `data-id="${id}" aria-label="${nombreCarta(id)}"`;
  if (PREF.naipes === 'castellana')
    return `<div class="carta foto c-${p} ${extra}" ${lab}><img src="${RAIZ}naipes-castellana/${rr}${LETRA[c.s]}.svg" alt="" draggable="false">${ind}</div>`;
  if (PREF.naipes === 'clasicas' || PREF.naipes === 'grabado')
    return `<div class="carta foto c-${p} ${extra}" ${lab}><img src="${RAIZ}naipes-grabado/${rr}${LETRA[c.s]}.webp" alt="" draggable="false">${ind}</div>`;
  return `<div class="carta c-${p} ${fig ? 'fig' : ''} ${extra}" ${lab}><span class="esq">${c.r}</span><svg class="palo"><use href="#p-${p}"/></svg>${fig ? `<span class="figtxt">${fig}</span>` : ''}</div>`;
}

/* ---------- Pista mnemotécnica: tema del palo + letras de la tabla fonética ---------- */
function pista(id) {
  const c = carta(id), tema = PM.temas[LETRA[c.s]] || '';
  const letras = String(c.r).split('').map(d => PM.fon[d] || '?').join(' + ');
  return { tema, num: c.r, letras };
}
const pistaTxt = id => { const p = pista(id); return `${PALOS_M[carta(id).s]}${p.tema ? ' → ' + p.tema : ''} · ${p.num} → ${p.letras}`; };

/* ---------- Fichas: personaje y relato de cada carta ---------- */
let FICHAS = LS.get('mn-memoria-fichas', {});
const ficha = id => FICHAS[id] || {};
function guardarFicha(id, datos) {
  const f = Object.assign({}, FICHAS[id] || {}, datos, { t: Date.now() });
  if (!f.personaje && !f.relato && !FOTO_URL[id]) delete FICHAS[id]; else FICHAS[id] = f;
  LS.set('mn-memoria-fichas', FICHAS);
}
const conPersonaje = () => BARAJA().filter(id => (ficha(id).personaje || '').trim());

/* ---------- Fotos (IndexedDB: localStorage se quedaría corto) ---------- */
const FOTO_URL = {};   // id → URL del blob, para dibujar sin esperar
const FOTOS = {
  _db: null,
  abrir() {
    if (this._db) return this._db;
    this._db = new Promise((ok, mal) => {
      if (!window.indexedDB) return mal(new Error('sin IndexedDB'));
      const r = indexedDB.open((window.__lsp || '') + 'mn-memoria', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos');
      r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
    });
    return this._db;
  },
  async op(modo, f) {
    const db = await this.abrir();
    return new Promise((ok, mal) => { const tx = db.transaction('fotos', modo), st = tx.objectStore('fotos'); const r = f(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => mal(tx.error); });
  },
  get(id) { return this.op('readonly', st => st.get(id)); },
  async put(id, blob) { await this.op('readwrite', st => st.put(blob, id)); if (FOTO_URL[id]) URL.revokeObjectURL(FOTO_URL[id]); FOTO_URL[id] = URL.createObjectURL(blob); },
  async del(id) { await this.op('readwrite', st => st.delete(id)); if (FOTO_URL[id]) URL.revokeObjectURL(FOTO_URL[id]); delete FOTO_URL[id]; },
  async cargarTodas() {
    try {
      const db = await this.abrir();
      await new Promise(ok => {
        const st = db.transaction('fotos').objectStore('fotos'), r = st.openCursor();
        r.onsuccess = () => { const c = r.result; if (!c) return ok(); FOTO_URL[c.key] = URL.createObjectURL(c.value); c.continue(); };
        r.onerror = () => ok();
      });
    } catch (e) { }
  }
};
// reduce la foto (lado mayor 640 px, JPEG) para que ocupe poco
function reducirFoto(file, lado = 640) {
  return new Promise((ok, mal) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, lado / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u);
      cv.toBlob(b => b ? ok(b) : mal(new Error('foto')), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(u); mal(new Error('No se pudo leer la imagen')); };
    img.src = u;
  });
}
const fotoHTML = (id, cls = 'fotoP') => FOTO_URL[id] ? `<img class="${cls}" src="${FOTO_URL[id]}" alt="">` : '';

/* ---------- Avisos, ventanas y pantallas ---------- */
let tAviso;
function aviso(t) { const a = $('aviso'); a.textContent = t; a.classList.remove('oculto'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.add('oculto'), 2600); }
function ventana(html, botones) {
  $('ventana').innerHTML = html + `<div class="botones">${botones.map((b, k) => `<button class="${b.clase || 'si'}" data-k="${k}">${b.t}</button>`).join('')}</div>`;
  $('velo').classList.remove('oculto');
  $('ventana').scrollTop = 0;
  $('ventana').querySelectorAll('.botones button').forEach(e => e.onclick = () => { $('velo').classList.add('oculto'); botones[+e.dataset.k].f && botones[+e.dataset.k].f(); });
}
const PINTAR = {};   // cada pantalla pone aquí su función de pintar
let pantalla = 'inicio';
function ir(id, ...args) {
  if (typeof SALIR_TEST === 'function' && pantalla === 'memorizar' && id !== 'memorizar') SALIR_TEST();
  pantalla = id;
  for (const s of document.querySelectorAll('section')) s.classList.toggle('oculto', s.id !== id);
  window.scrollTo(0, 0);
  PINTAR[id] && PINTAR[id](...args);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir(b.dataset.ir); });
const fmtSeg = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; };
const fmtFecha = t => new Date(t).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/* ---------- Inicio ---------- */
PINTAR.inicio = () => {
  const b = BARAJA(), hechas = conPersonaje().length;
  $('abanico').innerHTML = ['02c', '01o', '12e', '07b'].map(id => htmlCarta(id)).join('');
  [...$('abanico').children].forEach((el, k) => el.style.transform = `rotate(${(k - 1.5) * 9}deg) translateY(${Math.abs(k - 1.5) * 6}px)`);
  $('cuentaIni').innerHTML = `Fichas con personaje: <b>${hechas}</b> de ${b.length}`;
  const h = LS.get('mn-memoria-historial', []);
  const u = h[0];
  $('ultimoIni').textContent = u ? `Último test: ${u.ok} de ${u.n} (${fmtFecha(u.t)})` : 'Aún no has hecho ningún test';
};
