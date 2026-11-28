// Julepe · 🌍 jugar online (como las mesas de Mi Chinchorro, en el mismo Firebase).
// El móvil que crea la mesa (anfitrión) lleva la partida: reparte, mueve a los bots y comprueba las jugadas.
// Los demás (invitados) ven lo que publica y le mandan lo que deciden, cambian y echan. Cada uno recibe solo sus cartas.
// Firestore: mesas/{código} con reglas.juego = 'julepe' (así Mi Chinchorro no las confunde con las suyas),
// publico (la mesa tal como se ve), sentados/{uid}, manos/{uid}, acciones y privado/estado (la partida entera, para seguir otro día).
'use strict';
let ONLINE = null;
const esAnfitrion = () => !!(ONLINE && ONLINE.rol === 'anfitrion' && ONLINE.empezada);
const esInvitado = () => !!(ONLINE && ONLINE.rol === 'invitado' && ONLINE.empezada);
const limpiar = x => JSON.parse(JSON.stringify(x));
const LETRAS_COD = 'ABCDEFGHJKLMNPRSTUVXYZ';
const miUid = () => window.__uid || (window.Nube && window.Nube.usuario && window.Nube.usuario.uid);
let INVITA = (() => { try { const c = (new URLSearchParams(location.search).get('mesa') || '').trim().toUpperCase(); return /^[A-Z]{4}$/.test(c) ? c : null; } catch (e) { return null; } })();
if (INVITA) try { history.replaceState(null, '', location.pathname); } catch (e) { }

// Red de pruebas: varias pestañas del mismo navegador (no sale a internet), igual que en Mi Chinchorro
const RED_LOCAL = {
  _k: (...p) => 'red:' + p.join('/'),
  _get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  _set(k, v) { localStorage.setItem(k, JSON.stringify(v)); this._fire(k); },
  _subs: [],
  _fire(k) { for (const s of this._subs.slice()) if (k.startsWith(s.pref)) setTimeout(s.cb, 0); },
  _on(pref, cb) { const s = { pref, cb }; this._subs.push(s); const h = e => { if (e.key && e.key.startsWith(pref)) cb(); }; addEventListener('storage', h); setTimeout(cb, 0); return () => { this._subs = this._subs.filter(x => x !== s); removeEventListener('storage', h); }; },
  async crear(c, d) { if (this._get(this._k('mesa', c))) throw new Error('existe'); this._set(this._k('mesa', c), d); },
  async leer(c) { return this._get(this._k('mesa', c)); },
  escuchar(c, cb) { const k = this._k('mesa', c); return this._on(k, () => cb(this._get(k))); },
  async publicar(c, d) { const k = this._k('mesa', c); this._set(k, Object.assign(this._get(k) || {}, d)); },
  async sentar(c, uid, d) { this._set(this._k('sent', c, uid), d); },
  escucharSentados(c, cb) { const pref = this._k('sent', c) + '/'; return this._on(pref, () => { const l = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pref)) l.push(Object.assign({ uid: k.slice(pref.length) }, this._get(k))); } cb(l); }); },
  async mano(c, uid, cartas) { this._set(this._k('mano', c, uid), { cartas }); },
  escucharMano(c, uid, cb) { const k = this._k('mano', c, uid); return this._on(k, () => { const v = this._get(k); if (v) cb(v.cartas); }); },
  async accion(c, d) { this._set(this._k('acc', c) + '/' + Date.now() + Math.random(), d); },
  async misMesas(uid) { const l = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && /^red:mesa\/[A-Z]{4}$/.test(k)) { const d = this._get(k); if (d && (d.miembros || []).includes(uid)) l.push(Object.assign({ codigo: k.slice(-4) }, d)); } } return l; },
  async guardarPriv(c, d) { localStorage.setItem(this._k('priv', c), JSON.stringify(d)); },
  async leerPriv(c) { return this._get(this._k('priv', c)); },
  async levantar(c, uid) { localStorage.removeItem(this._k('sent', c, uid)); this._fire(this._k('sent', c) + '/'); },
  async borrarMesa(c) { for (const k of Object.keys(localStorage)) if (k.startsWith('red:') && k.split('/')[1] === c) localStorage.removeItem(k); this._fire(this._k('mesa', c)); },
  escucharAcciones(c, cb) { const pref = this._k('acc', c) + '/'; return this._on(pref, () => { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(pref)) ks.push(k); } ks.sort().forEach(k => { const v = this._get(k); localStorage.removeItem(k); if (v) cb(v); }); }); }
};
const RED = () => (window.__redLocal ? RED_LOCAL : window.Nube && window.Nube.red);
async function conRed() {
  try { if (!window.__redLocal && window.Nube && !window.Nube.red) await window.Nube.cargar(); } catch (e) { }
  return RED();
}

/* ---------- Pantalla «Jugar online» y Mis mesas ---------- */
const DIAS_CADUCA = 90;
const misCodigos = () => LS.get('mn-julepe-mismesas', []);
function recordarMesa(c) { LS.set('mn-julepe-mismesas', [c].concat(misCodigos().filter(x => x !== c)).slice(0, 40)); }
function olvidarMesa(c) { LS.set('mn-julepe-mismesas', misCodigos().filter(x => x !== c)); }
const esJulepe = m => !!(m && m.reglas && m.reglas.juego === 'julepe');
const nombreMesa = m => (m && m.nombre) || `Mesa de ${(m && m.nombreAnf) || '…'}`;
const ESTADO_MESA = { espera: '🪑 Esperando', jugando: '▶ Jugando', pausa: '⏸ En pausa' };
function haceCuanto(t) {
  if (!t) return ''; const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`;
}
const pintarOnline = h => { $('onlineCuerpo').innerHTML = h; };
$('bOnline').onclick = () => { if (!miUid()) return aviso('Entra antes con Google ☁️'); ir('online'); pantallaOnline(); };
$('bVolverOnline').onclick = () => {
  if (ONLINE && !ONLINE.empezada) { salirOnline(); return pantallaOnline(); }
  salirOnline(); ir('inicio');
};
function pantallaOnline() {
  const logeado = !!miUid(), inv = INVITA;
  pintarOnline(`${inv ? `<div class="invita">🂠 ¡Te han invitado a la mesa de julepe <span style="letter-spacing:3px">${inv}</span>!<br><small style="font-weight:600">${logeado ? 'Pulsa «Sentarme» y a jugar' : 'Primero entra con Google y luego siéntate'}</small></div>` : ''}
    ${logeado && !inv ? `<div class="grupo"><h3>🗂️ Mis mesas de julepe</h3><div id="listaMesas"><div class="nota">Mirando tus mesas… ⏳</div></div></div>` : ''}
    <div class="grupo"><h3>Sentarme en una mesa</h3><input class="inpcod" id="inpCod" maxlength="4" placeholder="CÓDIGO" autocomplete="off" autocapitalize="characters" value="${inv || ''}">
      ${logeado ? '<button class="grande" id="bUnirme" style="width:100%;margin-top:10px">🔑 Sentarme</button>'
      : '<button class="grande" id="bEntrarSentar" style="width:100%;margin-top:10px">☁️ Entrar con Google</button>'}</div>
    ${logeado ? `<div class="grupo"><h3>Crear una mesa nueva</h3>
      <input class="inpnom" id="inpNomMesa" maxlength="24" placeholder="Nombre: Con mamá, Primos…" autocomplete="off">
      <div class="nota" style="margin:8px 0 10px">Te dará un código y un enlace para invitar. La mesa se queda guardada para jugar otros días. Los huecos los ocupan tus rivales de siempre.</div>
      <button class="grande" id="bCrearMesa" style="width:100%">➕ Crear mesa</button></div>` : ''}`);
  if (logeado) {
    $('bCrearMesa').onclick = () => { INVITA = null; crearMesa(($('inpNomMesa').value || '').trim()); };
    $('bUnirme').onclick = () => { const c = ($('inpCod').value || '').trim().toUpperCase(); if (c === INVITA) INVITA = null; if (!/^[A-Z]{4}$/.test(c)) return aviso('El código tiene 4 letras'); abrirMesa(c); };
    if (!inv) pintarMisMesas();
  } else $('bEntrarSentar').onclick = async () => {
    if (!window.Nube) return aviso('Sin conexión ahora mismo 📵');
    try { await window.Nube.entrar(); try { localStorage.setItem('mc-nube', '1'); } catch (e) { } pintarNube(); pantallaOnline(); } catch (e) { aviso('No se pudo entrar. ¿Hay internet?'); }
  };
}
async function pintarMisMesas() {
  const red = await conRed(), uid = miUid(); if (!$('listaMesas')) return;
  if (!red) { $('listaMesas').innerHTML = '<div class="nota">Sin conexión ahora mismo 📵</div>'; return; }
  let lista = [];
  try { lista = (await red.misMesas(uid)).filter(esJulepe); } catch (e) { console.warn('misMesas', e); }
  const vistas = new Set(lista.map(m => m.codigo));
  for (const c of misCodigos()) if (!vistas.has(c)) { try { const m = await red.leer(c); if (m && esJulepe(m)) lista.push(Object.assign({ codigo: c }, m)); else if (!m) olvidarMesa(c); } catch (e) { } }
  const ocultas = new Set(LS.get('mn-julepe-ocultas', [])), ahora = Date.now();
  for (const m of lista.slice()) { const act = m.actividad || m.creada || 0; if (m.anfitrion === uid && act && ahora - act > DIAS_CADUCA * 864e5) { red.borrarMesa(m.codigo).catch(() => { }); lista.splice(lista.indexOf(m), 1); } }
  lista = lista.filter(m => !ocultas.has(m.codigo)).sort((a, b) => (b.actividad || b.creada || 0) - (a.actividad || a.creada || 0));
  if (!$('listaMesas')) return;
  if (!lista.length) { $('listaMesas').innerHTML = '<div class="nota">Aún no tienes mesas de julepe. Crea una abajo o siéntate con un código 👇</div>'; return; }
  $('listaMesas').innerHTML = lista.map(m => {
    const mia = m.anfitrion === uid, gente = m.publico && m.publico.jugadores ? m.publico.jugadores.map(j => j.nombre) : [m.nombreAnf];
    return `<div class="mesaFila"><button class="mesaAbrir" data-c="${m.codigo}"><b>${esc(nombreMesa(m))}</b> <span class="mesaCod">${m.codigo}</span>
      <small>${ESTADO_MESA[m.estado] || ''} · ${mia ? 'tuya' : 'de ' + esc(m.nombreAnf || '…')} · ${haceCuanto(m.actividad || m.creada)}</small>
      <small style="opacity:.75">${esc(gente.filter(Boolean).join(', '))}</small></button>
      <button class="mesaQuitar" data-c="${m.codigo}" data-mia="${mia ? 1 : ''}" data-n="${esc(nombreMesa(m))}" aria-label="${mia ? 'Cerrar mesa' : 'Quitar de mi lista'}">${mia ? '🗑' : '✕'}</button></div>`;
  }).join('');
  $('listaMesas').querySelectorAll('.mesaAbrir').forEach(b => b.onclick = () => abrirMesa(b.dataset.c));
  $('listaMesas').querySelectorAll('.mesaQuitar').forEach(b => b.onclick = () => b.dataset.mia
    ? ventana(`<h2>¿Cerrar la mesa?</h2><div class="sub">«${b.dataset.n}» se borrará para todos.</div>`, [{ t: '🗑 Cerrar mesa', f: async () => { try { await (await conRed()).borrarMesa(b.dataset.c); olvidarMesa(b.dataset.c); aviso('Mesa cerrada 🗑'); } catch (e) { aviso('No se pudo cerrar 📵'); } pantallaOnline(); } }, { t: 'No', clase: 'no' }])
    : ventana(`<h2>¿Quitar de tu lista?</h2><div class="sub">Podrás volver a sentarte con el código ${b.dataset.c}.</div>`, [{ t: '✕ Quitar', f: async () => { olvidarMesa(b.dataset.c); LS.set('mn-julepe-ocultas', LS.get('mn-julepe-ocultas', []).concat(b.dataset.c).slice(-60)); try { await (await conRed()).levantar(b.dataset.c, miUid()); } catch (e) { } pantallaOnline(); } }, { t: 'No', clase: 'no' }]));
}
async function abrirMesa(c) {
  if (!miUid()) return aviso('Entra antes con Google ☁️');
  const red = await conRed(); if (!red) return aviso('Sin conexión ahora mismo 📵');
  let m = null;
  try { m = await red.leer(c); } catch (e) { return aviso('No se pudo mirar la mesa 📵'); }
  if (!m) { olvidarMesa(c); if ((LS.get('mn-julepe-online', null) || {}).codigo === c) LS.del('mn-julepe-online'); if (!$('online').classList.contains('oculto')) pantallaOnline(); return aviso('Esa mesa ya no existe'); }
  if (!esJulepe(m)) return ventana(`<h2>Esa mesa es de chinchón 🃏</h2><div class="sub">La mesa ${c} es de Mi Chinchorro.</div>`,
    [{ t: '🃏 Abrirla en Mi Chinchorro', f: () => { location.href = '../../MiChinchorro/?mesa=' + c; } }, { t: 'No', clase: 'no' }]);
  const uid = miUid();
  if (m.anfitrion === uid) return m.estado === 'espera' || !m.publico ? abrirSala(c, m) : reanudarMesa(c, m);
  recordarMesa(c);
  if (m.estado === 'pausa') return aviso(`⏸ En pausa: espera a que ${m.nombreAnf || 'quien creó la mesa'} la siga`);
  const estoy = !!(m.publico && m.publico.jugadores && m.publico.jugadores.some(j => j.uid === uid));
  try { await red.sentar(c, uid, limpiar({ nombre: PREF.nombre || 'Invitado', avatar: miAvatar(), t: Date.now(), quiere: 'silla' })); } catch (e) { return aviso('No se pudo entrar en la mesa 📵'); }
  entrarInvitado(c, m, estoy);
}

/* ---------- Invitar ---------- */
const enlaceMesa = c => location.origin + location.pathname.replace(/index\.html$/, '') + '?mesa=' + c;
const textoInvitacion = c => `🂠 ¡${PREF.nombre || 'Te'} ${PREF.nombre ? 'te invita' : 'invitan'} a jugar al julepe${ONLINE && ONLINE.nombre ? ` en la mesa «${ONLINE.nombre}»` : ''}!\nCódigo: ${c}\nEntra aquí 👉 ${enlaceMesa(c)}`;
async function invitar() {
  const c = ONLINE && ONLINE.codigo; if (!c) return;
  const txt = textoInvitacion(c);
  if (navigator.share) { try { await navigator.share({ title: 'Julepe · MisNaipes', text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const caja = $('cajaCompartir'); if (!caja) return;
  const t = encodeURIComponent(txt);
  caja.innerHTML = `<div class="compartir"><a href="https://wa.me/?text=${t}" target="_blank" rel="noopener">💬 WhatsApp</a>
    <a href="https://t.me/share/url?url=${encodeURIComponent(enlaceMesa(c))}&text=${encodeURIComponent(txt.split('\n').slice(0, 2).join('\n'))}" target="_blank" rel="noopener">✈️ Telegram</a>
    <a href="mailto:?subject=${encodeURIComponent('Partida de julepe')}&body=${t}">✉️ Email</a><button id="bCopiarInv">📋 Copiar</button></div>`;
  $('bCopiarInv').onclick = async () => { try { await navigator.clipboard.writeText(txt); aviso('Invitación copiada 📋'); } catch (e) { aviso('No se pudo copiar'); } };
}

/* ---------- Anfitrión: crear, sala, empezar ---------- */
async function crearMesa(nombre) {
  const red = await conRed(); if (!red) return aviso('Sin conexión ahora mismo 📵');
  const uid = miUid(); let codigo = null, datos = null;
  for (let k = 0; k < 6 && !codigo; k++) {
    const c = Array.from({ length: 4 }, () => LETRAS_COD[Math.floor(Math.random() * LETRAS_COD.length)]).join('');
    datos = limpiar({ anfitrion: uid, nombreAnf: PREF.nombre || 'Anfitriona', avatarAnf: miAvatar(), nombre: (nombre || '').slice(0, 24), miembros: [uid], estado: 'espera',
      reglas: { juego: 'julepe', jugadores: JP.jugadores, fichas: JP.fichas }, creada: Date.now(), actividad: Date.now() });
    try { await red.crear(c, datos); codigo = c; } catch (e) { if (!/existe|exists|permission/i.test(String(e && (e.code || e.message)))) return aviso('No se pudo crear la mesa 📵'); }
  }
  if (!codigo) return aviso('No se pudo crear la mesa, prueba otra vez');
  abrirSala(codigo, datos);
}
function abrirSala(codigo, m) {
  salirOnline();
  ONLINE = { rol: 'anfitrion', codigo, uid: miUid(), sentados: [], unsubs: [], nombre: (m && m.nombre) || '', miembros: ((m && m.miembros) || [miUid()]).slice(),
    total: Math.min(6, Math.max(3, (m && m.reglas && m.reglas.jugadores) || JP.jugadores)), fichas: (m && m.reglas && m.reglas.fichas) || JP.fichas, dichos: [], seq: 0 };
  recordarMesa(codigo);
  LS.set('mn-julepe-online', { rol: 'anfitrion', codigo, t: Date.now() });
  escucharSillas(codigo);
  ir('online'); salaAnfitrion();
}
function escucharSillas(codigo) {
  const red = RED(), uid = miUid();
  ONLINE.unsubs.push(red.escucharSentados(codigo, l => {
    if (!ONLINE || ONLINE.codigo !== codigo || ONLINE.rol !== 'anfitrion') return;
    ONLINE.sentados = l.filter(x => x.uid !== uid).sort((a, b) => (a.t || 0) - (b.t || 0));
    const nuevos = ONLINE.sentados.map(x => x.uid).filter(u => !ONLINE.miembros.includes(u));
    if (nuevos.length) { ONLINE.miembros = ONLINE.miembros.concat(nuevos); red.publicar(codigo, { miembros: ONLINE.miembros, actividad: Date.now() }).catch(() => { }); }
    if (ONLINE.empezada) sillasFuera(); else salaAnfitrion();
  }));
}
function salaAnfitrion() {
  if (!ONLINE || ONLINE.rol !== 'anfitrion' || ONLINE.empezada || $('online').classList.contains('oculto')) return;
  const per = ONLINE.sentados.slice(0, ONLINE.total - 1), bots = rivalesJulepe().concat(NOMBRES_P).filter((n, k, a) => a.indexOf(n) === k && n !== PREF.avatar && n.toLowerCase() !== (PREF.nombre || '').toLowerCase()).slice(0, ONLINE.total - 1 - per.length);
  const fila = (av, n, extra) => `<div class="sentado">${avatarSVGmini(av)}${esc(n)}<small>${extra}</small></div>`;
  pintarOnline(`<div class="grupo"><h3>${esc(ONLINE.nombre || 'Tu mesa de julepe')}</h3>
      <div class="nota">Código para sentarse:</div><div class="codigo">${ONLINE.codigo}</div>
      <button class="grande" id="bInvitar" style="width:100%;margin-top:8px">📨 Invitar</button><div id="cajaCompartir"></div></div>
    <div class="grupo"><h3>¿Cuántos sois en la mesa?</h3><div class="seg">${[3, 4, 5, 6].map(n => `<button data-n="${n}" aria-pressed="${ONLINE.total === n}">${n}</button>`).join('')}</div>
      <div style="margin-top:10px">${fila(miAvatar(), PREF.nombre || 'Tú', 'tú · repartes')}${per.map(x => fila(avatarSeguro(x.avatar), x.nombre || 'Invitado', 'sentado ✓')).join('')}${bots.map(n => fila(n, n, '🤖 ' + ['Fácil', 'Normal', 'Difícil', 'Experta'][nivelRival(n)])).join('')}</div>
      <div class="nota">${ONLINE.sentados.length ? '' : 'Esperando a que se sienten… Puedes empezar ya: los huecos los juegan los bots, y quien llegue luego se sienta en el sitio de un bot.'}</div></div>
    <button class="grande" id="bEmpezarMesa" style="width:100%">▶ Empezar a jugar</button>`);
  $('bInvitar').onclick = invitar;
  $('onlineCuerpo').querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    ONLINE.total = +b.dataset.n; RED().publicar(ONLINE.codigo, { reglas: { juego: 'julepe', jugadores: ONLINE.total, fichas: ONLINE.fichas } }).catch(() => { }); salaAnfitrion();
  });
  $('bEmpezarMesa').onclick = empezarMesa;
}
function botLibre(usados) {
  const n = rivalesJulepe().concat(NOMBRES_P).find(b => !usados.has(b.toLowerCase()) && b !== PREF.avatar) || 'Rival';
  return { nombre: n, nivel: nivelRival(n) };
}
const usadosMesa = () => new Set(J.jug.map(p => (p.nombre || '').toLowerCase()).concat((PREF.nombre || '').toLowerCase()));
function aBot(p) {
  const b = (p.bot && !J.jug.some(q => q !== p && q.nombre === p.bot.nombre)) ? p.bot : botLibre(usadosMesa());
  Object.assign(p, { nombre: b.nombre, avatar: null, nivel: b.nivel, uid: null, remoto: false, bot: b });
}
function empezarMesa() {
  const per = ONLINE.sentados.slice(0, ONLINE.total - 1);
  const usados = new Set([(PREF.nombre || '').toLowerCase()].concat(per.map(x => (x.nombre || '').toLowerCase())));
  const bots = []; for (let k = per.length; k < ONLINE.total - 1; k++) { const b = botLibre(usados); usados.add(b.nombre.toLowerCase()); bots.push(b); }
  nuevaPartidaJ({ nombres: [PREF.nombre || 'Tú'].concat(per.map(x => x.nombre || 'Invitado'), bots.map(b => b.nombre)), humanos: [true], niveles: [1].concat(per.map(() => 1), bots.map(b => b.nivel)), puesta: 1, fichas: ONLINE.fichas });
  J.jug[0].uid = ONLINE.uid; J.jug[0].avatar = miAvatar();
  per.forEach((x, k) => Object.assign(J.jug[k + 1], { uid: x.uid, remoto: true, avatar: avatarSeguro(x.avatar) }));
  bots.forEach((b, k) => J.jug[per.length + 1 + k].bot = b);
  empezarComoAnfitrion();
  RED().publicar(ONLINE.codigo, { estado: 'jugando', actividad: Date.now() }).catch(() => { });
  fichasAntes = null; ultimaFase = null;
  arrancarMano();
}
function empezarComoAnfitrion() {
  ONLINE.empezada = true; ONLINE.manosPub = {};
  ONLINE.unsubs.push(RED().escucharAcciones(ONLINE.codigo, a => onAccion(a)));
}

/* ---------- Anfitrión durante la partida ---------- */
// lo que se ve de la mesa (índices de la partida del anfitrión; cada invitado lo gira para verse abajo)
function publicoJ() {
  return {
    jugadores: J.jug.map(p => ({ nombre: p.nombre, avatar: p.avatar || null, uid: p.uid || null, nivel: p.remoto ? null : (p.nivel ?? 1), fichas: p.fichas,
      decision: p.decision || null, entra: !!p.entra, bazas: p.bazas || 0, cambio: p.cambio || null, n: p.mano.length })),
    dealer: J.dealer, turno: J.turno, fase: J.fase, muestra: J.muestra, muestraCogida: !!J.muestraCogida, triunfo: J.triunfo, plato: J.plato, puesta: J.puesta,
    manoN: J.manoN, nMazo: J.mazo.length, baza: J.baza, ultimaBaza: J.ultimaBaza || null, bazaN: J.jug.reduce((a, p) => a + (p.bazas || 0), 0),
    resultado: J.fase === 'fin' ? J.resultado : null, pausaBaza: !!pausaBaza, llegando: llegando ?? null, dichos: ONLINE.dichos.slice(-6)
  };
}
let firmaPub = '';
function pubOnline() {
  if (!esAnfitrion() || !J) return;
  const P = limpiar(publicoJ()), firma = JSON.stringify(P);
  if (firma === firmaPub) return;
  firmaPub = firma; P.seq = ++ONLINE.seq;
  const red = RED(), c = ONLINE.codigo;
  J.jug.forEach(p => { if (p.remoto) { const k = p.mano.map(x => x.id).join(','); if (ONLINE.manosPub[p.uid] !== k) { ONLINE.manosPub[p.uid] = k; red.mano(c, p.uid, limpiar(p.mano)).catch(e => console.warn('mano', e)); } } });
  red.publicar(c, { publico: P, actividad: Date.now() }).catch(e => console.warn('publicar', e));
  LS.set('mn-julepe-online', { rol: 'anfitrion', codigo: c, t: Date.now() });
}
function dichoOnline(i, f) { if (esAnfitrion()) { ONLINE.dichos.push({ n: ++ONLINE.seq, i, f }); ONLINE.dichos = ONLINE.dichos.slice(-6); } }
// copia completa para seguir otro día (solo la lee el anfitrión)
function guardarNubeMesa() {
  if (!esAnfitrion()) return;
  if (J.fase === 'fin' || J.fase === 'nadie') ONLINE.finMano = { fichas: J.jug.map(p => p.fichas), plato: J.plato, dealer: J.dealer, manoN: J.manoN, n: J.jug.length };
  const hist = J.historial; J.historial = [];
  try { RED().guardarPriv(ONLINE.codigo, { json: JSON.stringify({ J, seq: ONLINE.seq, finMano: ONLINE.finMano || null }), t: Date.now() }).catch(e => console.warn('priv', e)); } finally { J.historial = hist; }
}
// una persona que se ha levantado: su sitio lo juega un bot
function sillasFuera() {
  if (!esAnfitrion()) return;
  const sent = new Set(ONLINE.sentados.map(x => x.uid));
  let cambio = false;
  J.jug.forEach((p, i) => {
    if (!p.remoto || sent.has(p.uid)) return;
    const nom = p.nombre; aBot(p); cambio = true;
    aviso(`${nom} se levanta: juega ${p.nombre} 🤖`);
    if (J.turno === i && esperandoRemoto) { esperandoRemoto = false; clearTimeout(tRemoto); paso(); }
  });
  if (cambio) pintar();
}
// al empezar cada mano: quien ha llegado se sienta en el sitio de un bot (con sus fichas) o en una silla nueva
function sillasNuevas() {
  if (!esAnfitrion()) return;
  for (const x of ONLINE.sentados) {
    if (J.jug.some(p => p.uid === x.uid)) continue;
    const i = J.jug.findIndex((p, k) => k > 0 && !p.remoto);
    if (i > 0) {
      const p = J.jug[i], antes = p.nombre;
      if (!p.bot) p.bot = { nombre: p.nombre, nivel: p.nivel };
      Object.assign(p, { nombre: x.nombre || 'Invitado', avatar: avatarSeguro(x.avatar), uid: x.uid, remoto: true, nivel: 1 });
      aviso(`${p.nombre} se sienta en el sitio de ${antes} 🪑`);
    } else if (J.jug.length < 6) {
      J.jug.push({ nombre: x.nombre || 'Invitado', avatar: avatarSeguro(x.avatar), uid: x.uid, remoto: true, humano: false, nivel: 1, fichas: ONLINE.fichas, mano: [], bazas: 0, sin: [], descarte: [] });
      if (fichasAntes) fichasAntes.push(ONLINE.fichas);
      aviso(`${x.nombre} se une a la mesa ➕`);
    }
  }
}
let tRemoto = null, esperandoRemoto = false;
// le toca a una persona de otro móvil: se espera su jugada (si tarda mucho, juega la app por ella)
function esperarRemoto(t) {
  esperandoRemoto = true; clearTimeout(tRemoto);
  const clave = `${J.manoN}/${J.fase}/${J.turno}/${J.baza.length}/${J.jug.reduce((a, p) => a + (p.bazas || 0), 0)}`;
  tRemoto = setTimeout(() => {
    if (!esAnfitrion() || !esperandoRemoto) return;
    const ahora = `${J.manoN}/${J.fase}/${J.turno}/${J.baza.length}/${J.jug.reduce((a, p) => a + (p.bazas || 0), 0)}`;
    if (ahora !== clave) return;
    esperandoRemoto = false;
    aviso(`${J.jug[t].nombre} tarda… juega la app por ella 🤖`);
    jugadaMaquina(t);
  }, 60000);
}
async function onAccion(a) {
  if (!esAnfitrion() || !a || ocupado) { if (a && esAnfitrion() && ocupado) setTimeout(() => onAccion(a), 300); return; }
  const t = J.turno, p = J.jug[t];
  if (!p || !p.remoto || p.uid !== a.uid || a.manoN !== J.manoN || a.fase !== J.fase) return;
  esperandoRemoto = false; clearTimeout(tRemoto);
  ocupado = true;
  try {
    if (a.tipo === 'decidir' && J.fase === 'decidir') decidirJ(t, !!a.entra);
    else if (a.tipo === 'cambiar' && J.fase === 'cambio') {
      const ids = (a.ids || []).filter(id => p.mano.some(c => c.id === id)).slice(0, 5);
      cambiarJ(t, ids, !!a.muestra && t === J.dealer); pintar();
      if (ids.length) { await volar(sitio(t), $('jMuestra'), dorsoHTML, VUELO() * 0.8); await volar($('jMuestra'), sitio(t), dorsoHTML, VUELO() * 0.8); }
    } else if (a.tipo === 'jugar' && J.fase === 'jugar') {
      if (!legalesJ(t).some(c => c.id === a.id)) { ocupado = false; return paso(); }
      const c = p.mano.find(x => x.id === a.id), desde = sitio(t).getBoundingClientRect();
      const r = jugarCartaJ(t, a.id);
      await animarJugada(desde, c, r);
    } else { ocupado = false; return paso(); }
  } finally { ocupado = false; }
  paso();
}
async function reanudarMesa(c, m) {
  const red = await conRed();
  let g = null; try { const p = await red.leerPriv(c); if (p && p.json) g = JSON.parse(p.json); } catch (e) { console.warn('leerPriv', e); }
  if (!g || !g.J) return aviso('No encuentro la partida guardada 🤔');
  salirOnline();
  J = g.J; J.historial = J.historial || [];
  ONLINE = { rol: 'anfitrion', codigo: c, uid: miUid(), sentados: [], unsubs: [], nombre: (m && m.nombre) || '', miembros: ((m && m.miembros) || [miUid()]).slice(), total: J.jug.length, fichas: (m.reglas && m.reglas.fichas) || JP.fichas, dichos: [], seq: g.seq || 0 };
  recordarMesa(c); escucharSillas(c); empezarComoAnfitrion();
  red.publicar(c, { estado: 'jugando', actividad: Date.now() }).catch(() => { });
  aviso(m && m.estado === 'pausa' ? '▶ ¡Seguimos la partida!' : '¡Mesa recuperada! 🙌');
  fichasAntes = null; ultimaFase = null;
  // la mano a medias no se puede seguir con seguridad: se vuelve a repartir (las fichas son las del final de la última mano)
  const f = g.finMano;
  if (J.fase !== 'fin' && J.fase !== 'nadie' && f && f.n === J.jug.length) { J.jug.forEach((p, i) => p.fichas = f.fichas[i]); J.plato = f.plato; J.dealer = f.dealer; J.manoN = f.manoN; }
  ONLINE.finMano = f || null;
  arrancarMano();
}
function pausarMesa() {
  if (!esAnfitrion()) return;
  guardarNubeMesa();
  RED().publicar(ONLINE.codigo, { estado: 'pausa', actividad: Date.now() }).catch(() => { });
  salirOnline(); clearTimeout(reloj); enPartida = false; $('velo').classList.add('oculto');
  aviso('⏸ Partida en pausa. Seguidla cuando queráis'); ir('online'); pantallaOnline();
}

/* ---------- Invitado ---------- */
function entrarInvitado(codigo, m, vuelta) {
  salirOnline();
  const red = RED(), uid = miUid();
  ONLINE = { rol: 'invitado', codigo, uid, unsubs: [], nombreAnf: m.nombreAnf || 'quien creó la mesa', nombre: m.nombre || '', mano: [], cola: [], ultP: null, seat: -1, empezada: false, pend: false };
  LS.set('mn-julepe-online', { rol: 'invitado', codigo, t: Date.now() });
  if (vuelta) aviso('¡De vuelta en la mesa! 🙌');
  ir('online');
  pintarOnline(`<div class="grupo"><h3>${esc(nombreMesa(m))} · ${codigo}</h3><div class="sentado">${avatarSVGmini(avatarSeguro(m.avatarAnf))}${esc(m.nombreAnf || '')}<small>reparte</small></div>
    <div class="sub" style="margin-top:12px" id="esperaInv">¡Ya tienes sitio! 🪑<br>${m.estado === 'jugando' ? 'Te sientas en el sitio de un bot en cuanto empiece la mano siguiente ⏳' : `Esperando a que ${esc(m.nombreAnf || 'quien creó la mesa')} empiece la partida…`}</div></div>
    <button class="secund" id="bMisMesasInv" style="width:100%">🗂️ Volver a Mis mesas</button>`);
  $('bMisMesasInv').onclick = () => { salirOnline(); pantallaOnline(); };
  ONLINE.unsubs.push(red.escucharMano(codigo, uid, cartas => { if (!ONLINE || ONLINE.rol !== 'invitado') return; ONLINE.mano = cartas || []; if (ONLINE.empezada && !ocupado && ONLINE.ultP) { J = vistaDe(ONLINE.ultP); pintar(); } }));
  ONLINE.unsubs.push(red.escuchar(codigo, d => onMesaInvitado(d)));
}
function onMesaInvitado(d) {
  if (!ONLINE || ONLINE.rol !== 'invitado') return;
  if (!d) { salirOnline(); enPartida = false; return ventana('<h2>Mesa cerrada</h2><div class="sub">Esta mesa ya no existe.</div>', [{ t: 'Al inicio', f: () => ir('inicio') }]); }
  if (d.estado === 'pausa') { const n = ONLINE.nombreAnf; salirOnline(); enPartida = false; return ventana(`<h2>⏸ Partida en pausa</h2><div class="sub">${esc(n)} la ha dejado para otro día. La seguiréis desde 🗂️ Mis mesas.</div>`, [{ t: 'Vale', f: () => { ir('online'); pantallaOnline(); } }]); }
  if (d.estado !== 'jugando' || !d.publico) return;
  const P = d.publico, s = P.jugadores.findIndex(j => j.uid === ONLINE.uid);
  if (s < 0) return;                      // aún sin silla (se sienta en la mano siguiente)
  if (!ONLINE.empezada) { ONLINE.empezada = true; ONLINE.seat = s; enPartida = true; ir('juego'); }
  ONLINE.seat = s;
  ONLINE.cola.push(P); if (!ONLINE.procesando) procesarCola();
}
// cada jugador se ve abajo: se gira la mesa para que su sitio sea el 0
function vistaDe(P) {
  const n = P.jugadores.length, s = ONLINE ? ONLINE.seat : 0, r = g => (g - s + n) % n, G = k => (s + k) % n;
  const jug = Array.from({ length: n }, (_, k) => {
    const j = P.jugadores[G(k)];
    return { nombre: k === 0 ? (PREF.nombre || j.nombre) : j.nombre, avatar: k === 0 ? null : j.avatar, uid: j.uid, remoto: !!j.uid && k !== 0, humano: k === 0, nivel: j.nivel ?? 1,
      fichas: j.fichas, decision: j.decision, entra: j.entra, bazas: j.bazas, cambio: j.cambio, sin: [], descarte: [],
      mano: k === 0 ? (ONLINE.mano || []).slice() : Array.from({ length: j.n }, (_, x) => ({ id: -1 - x, s: 0, r: 1 })) };
  });
  const rot = b => (b || []).map(x => ({ i: r(x.i), c: x.c }));
  let res = null;
  if (P.resultado) {
    const R = P.resultado; res = Object.assign({}, R, { ganador: R.ganador == null ? null : r(R.ganador), julepes: (R.julepes || []).map(r) });
    if (R.bazas) res.bazas = Object.fromEntries(Object.entries(R.bazas).map(([k, v]) => [r(+k), v]));
  }
  return { jug, dealer: r(P.dealer), turno: r(P.turno), fase: P.fase, muestra: P.muestra, muestraCogida: P.muestraCogida, triunfo: P.triunfo, plato: P.plato, puesta: P.puesta,
    manoN: P.manoN, mazo: Array(P.nMazo).fill(null), baza: rot(P.baza), ultimaBaza: P.ultimaBaza ? { cartas: rot(P.ultimaBaza.cartas), gana: r(P.ultimaBaza.gana) } : null,
    resultado: res, vistas: [], historial: [], descartes: [] };
}
const vistoDicho = new Set();
async function procesarCola() {
  ONLINE.procesando = true;
  try {
    while (ONLINE && ONLINE.rol === 'invitado' && ONLINE.cola.length) {
      const P = ONLINE.cola.shift(), prev = ONLINE.ultP;
      if (prev && P.seq <= prev.seq) continue;
      ONLINE.ultP = P; ONLINE.pend = false;
      await aplicarP(P, prev);
    }
  } finally { if (ONLINE) ONLINE.procesando = false; }
}
async function aplicarP(P, prev) {
  ocupado = true;
  try {
    const nueva = !prev || prev.manoN !== P.manoN || (prev.fase === 'nadie' && P.fase === 'decidir') || (prev.fase === 'fin' && P.fase !== 'fin');
    if (nueva) {
      $('velo').classList.add('oculto');
      J = vistaDe(P);
      const n = P.jugadores.length;
      if (prev && prev.fase === 'nadie' && fichasAntes && fichasAntes.length === n) { /* sigue la misma mano: se conservan */ }
      else if (prev && prev.fase === 'fin' && prev.jugadores.length === n) fichasAntes = vistaDe(prev).jug.map(p => p.fichas);
      else fichasAntes = J.jug.map(p => p.fichas + (P.plato === (P.puesta || 1) * n ? (P.puesta || 1) : 0));
      marcadas.clear(); nuevas.clear(); cogerMuestra = false; pausaBaza = false; llegando = null; eraMiTurno = false;
      pintar(); sonar('mezcla');
    } else {
      // cartas nuevas en la mesa: vuelan desde quien las echa (una a una, aunque lleguen varias de golpe)
      const antesN = (prev.baza || []).length, n = P.jugadores.length, r = g => (g - ONLINE.seat + n) % n;
      const cerr = P.bazaN > prev.bazaN && P.ultimaBaza, pasos = [];
      if (cerr) {
        const cs = P.ultimaBaza.cartas, ult = cs.length - 1;
        cs.forEach((x, k) => { if (k >= antesN) pasos.push({ x, cierra: k === ult, vista: k === ult ? Object.assign({}, P, { baza: [] }) : Object.assign({}, prev, { baza: cs.slice(0, k + 1) }) }); });
      }
      (P.baza || []).forEach((x, k) => { if (k >= (cerr ? 0 : antesN)) pasos.push({ x, cierra: false, vista: Object.assign({}, P, { baza: P.baza.slice(0, k + 1) }) }); });
      for (const { x, cierra, vista } of pasos) {
        if (!ONLINE) return;                              // la mesa se ha cerrado o pausado mientras tanto
        const i = r(x.i), el = i === 0 ? ($('mano').querySelector(`.carta[data-id="${x.c.id}"]`) || $('yoAv')) : sitio(i);
        const desde = el ? el.getBoundingClientRect() : null;
        J = vistaDe(vista); J.jug[0].mano = J.jug[0].mano.filter(c => c.id !== x.c.id);
        await animarJugada(desde, x.c, cierra ? { baza: 1 } : null);
      }
      if (!pasos.length && P.fase === 'cambio' && prev.fase === 'cambio' && P.turno !== prev.turno) {
        const t = r(prev.turno); J = vistaDe(P);
        if (t !== 0 && J.jug[t].cambio && J.jug[t].cambio.n) { pintar(); await volar(sitio(t), $('jMuestra'), dorsoHTML, VUELO() * 0.8); await volar($('jMuestra'), sitio(t), dorsoHTML, VUELO() * 0.8); }
      }
      if (!ONLINE) return;
      J = vistaDe(P);
    }
    // lo que dicen los bots en el móvil del anfitrión
    for (const d of P.dichos || []) if (ONLINE && !vistoDicho.has(d.n)) { vistoDicho.add(d.n); const i = (d.i - ONLINE.seat + P.jugadores.length) % P.jugadores.length; if (i !== 0) bocadillo(i, d.f); }
  } finally { ocupado = false; }
  pasoInvitado();
}
function pasoInvitado() {
  if (!ONLINE || !J) return;
  pintar();
  if (J.fase === 'fin' && ultimaFase !== 'fin') { ultimaFase = 'fin'; return verResultadoInvitado(); }
  if (J.fase === 'nadie' && ultimaFase !== 'nadie') { ultimaFase = 'nadie'; anotarNadieJ(); return ventana(`<h2>Nadie entra 🤷</h2><div class="sub" style="text-align:center">Todos ponen otra ficha. El plato sube a <b style="color:var(--oro)">${J.plato}</b></div>`, [{ t: 'Vale' }]); }
  ultimaFase = J.fase;
  const mio = ['decidir', 'cambio', 'jugar'].includes(J.fase) && J.turno === 0;
  if (mio && !eraMiTurno) vibrar('turno');
  eraMiTurno = mio;
}
function verResultadoInvitado() {
  const r = J.resultado; if (!r) return;
  anotarManoJ(r, fichasAntes || J.jug.map(p => p.fichas));
  const nom = i => i === 0 ? 'Tú' : esc(J.jug[i].nombre);
  if (r.ganador === 0) sonar('chinchon'); else if (r.julepes && r.julepes.includes(0)) sonar('raya');
  const tit = r.tipo === 'solo' ? (r.ganador === 0 ? '¡Te llevas el plato! 🎉' : `${nom(r.ganador)} se lleva el plato`) : r.ganador === null ? 'Empate: el plato se queda' : r.ganador === 0 ? `¡Ganas ${r.cobra} fichas! 🎉` : `${nom(r.ganador)} gana ${r.cobra}`;
  const fichas = '<ul class="res">' + J.jug.map((p, i) => { const d = fichasAntes ? p.fichas - fichasAntes[i] : 0; return `<li><span class="avatar peq">${avatarSVG(avatarDe(i))}</span><span class="n">${nom(i)}</span><span>${r.bazas && r.bazas[i] != null ? r.bazas[i] + ' b · ' : ''}🪙 ${p.fichas} <span class="${d > 0 ? 'mas' : d < 0 ? 'menos' : ''}">${d > 0 ? '+' : ''}${d}</span>${r.julepes && r.julepes.includes(i) ? ' <span class="menos">julepe</span>' : ''}</span></li>`; }).join('') + '</ul>';
  setTimeout(() => ventana(`<h2>${tit}</h2>${fichas}<div class="sub">${esc(ONLINE ? ONLINE.nombreAnf : '')} repartirá la siguiente mano.</div>`, [{ t: 'Vale' }]), 400);
}
function enviarAccion(a) {
  if (!esInvitado()) return;
  ONLINE.pend = true; ocupado = true; eraMiTurno = false;
  setTimeout(() => { if (ONLINE && ONLINE.pend) { ONLINE.pend = false; ocupado = false; pintar(); } }, 8000);
  RED().accion(ONLINE.codigo, limpiar(Object.assign({ uid: ONLINE.uid, t: Date.now(), manoN: J.manoN, fase: J.fase }, a)))
    .catch(() => { ONLINE.pend = false; ocupado = false; aviso('No llegó tu jugada 📵 Inténtalo otra vez'); pintar(); });
  // mientras llega la respuesta del anfitrión, se ve lo que has hecho
  if (a.tipo === 'decidir') { J.jug[0].decision = a.entra ? 'entra' : 'pasa'; J.jug[0].entra = a.entra; }
  pintar(); $('mensaje').textContent = '…';
}

/* ---------- Salir ---------- */
function salirOnline() {
  if (ONLINE) (ONLINE.unsubs || []).forEach(f => { try { f(); } catch (e) { } });
  if (ONLINE && ONLINE.rol === 'invitado' && ONLINE.empezada) { ocupado = false; }
  ONLINE = null; clearTimeout(tRemoto); esperandoRemoto = false; firmaPub = '';
}
function salirMesaOnline() {
  if (esAnfitrion()) return ventana('<h2>¿Dejar la mesa?</h2><div class="sub">La partida se queda en pausa y la seguiréis otro día desde 🗂️ Mis mesas.</div>',
    [{ t: '⏸ Pausar la partida', f: pausarMesa }, { t: 'Seguir jugando', clase: 'no' }]);
  ventana('<h2>¿Levantarte de la mesa?</h2><div class="sub">Un bot juega en tu sitio. Puedes volver a sentarte con el código mientras la partida siga.</div>',
    [{ t: 'Levantarme', f: async () => { const c = ONLINE.codigo; try { await RED().levantar(c, miUid()); } catch (e) { } LS.del('mn-julepe-online'); salirOnline(); enPartida = false; ir('inicio'); } },
    { t: 'Seguir jugando', clase: 'no' }]);
}

/* ---------- Al abrir la app ---------- */
function pintarBotonOnline() { $('bOnline').classList.toggle('oculto', !miUid() || !NUBE_OK); }
window.addEventListener('nube', () => {
  pintarBotonOnline();
  if (INVITA && miUid() && !ONLINE) { const c = INVITA; INVITA = null; ir('online'); pantallaOnline(); $('inpCod').value = c; abrirMesa(c); return; }
  volverSolo();
});
let autoVuelta = false;
function volverSolo() {
  if (autoVuelta || ONLINE || INVITA || !miUid()) return;
  const mo = LS.get('mn-julepe-online', null);
  if (!mo || !mo.t || Date.now() - mo.t > 3 * 3600e3 || $('inicio').classList.contains('oculto')) return;
  autoVuelta = true; abrirMesa(mo.codigo);
}
setTimeout(() => {
  pintarBotonOnline();
  if (INVITA) { if (miUid()) { const c = INVITA; INVITA = null; abrirMesa(c); } else { ir('online'); pantallaOnline(); if (window.Nube) window.Nube.cargar().catch(() => { }); } }
  else volverSolo();
}, 300);
