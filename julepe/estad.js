// Julepe · estadísticas, mis récords, liga de niveles, consejos y récords de todos (como en Mi Chinchorro).
// Se guardan en el móvil (mn-julepe-estad) y, con sesión de Google, se suman todos tus aparatos en la nube.
'use strict';
const LIGA_J = ['yo', 'n0', 'n1', 'n2', 'n3'], LIGA_JC = ['m', 'f', 'q', 'p', 'j', 'e'];
const EJ0 = { manos: 0, entradas: 0, platos: 0, solos: 0, julepes: 0, fichas: 0, bazas: 0, jugadas: 0, cinco: 0, empates: 0, nadie: 0, relojAgotados: 0,
  mejorPlato: 0, mejorRacha: 0, maxFichas: 0, racha: 0 };
for (const L of LIGA_J) for (const c of LIGA_JC) EJ0[`lg_${L}_${c}`] = 0;
const MAXIMOS = ['mejorPlato', 'mejorRacha', 'maxFichas'];       // al juntar aparatos: el máximo, no la suma
const LOCALES = ['racha', 't'];                                   // no se suman
let EJ = Object.assign({}, EJ0, LS.get(CLAVE_ESTAD_J(), {}));
function CLAVE_ESTAD_J() { return 'mn-julepe-estad'; }
const guardarEJ = () => { if (!EJ.desde) EJ.desde = new Date().toISOString().slice(0, 10); LS.set(CLAVE_ESTAD_J(), EJ); };
const subirNube = () => { try { if (window.Nube && window.Nube.usuario) window.Nube.subir().catch(e => console.warn('nube', e)); } catch (e) { } };

/* ---------- Apuntar ---------- */
function anotarNadieJ() { EJ = Object.assign({}, EJ0, LS.get(CLAVE_ESTAD_J(), {})); EJ.nadie++; guardarEJ(); }
function anotarManoJ(r, antes) {
  EJ = Object.assign({}, EJ0, LS.get(CLAVE_ESTAD_J(), {}));          // por si el reloj apuntó algo mientras tanto
  const yo = J.jug[0], entra = yo.entra, gano = r.ganador === 0;
  EJ.manos++;
  if (entra) EJ.entradas++;
  if (gano) { EJ.platos++; EJ.mejorPlato = Math.max(EJ.mejorPlato, r.cobra || 0); if (r.tipo === 'solo') EJ.solos++; }
  if (r.tipo === 'jugada') {
    if (entra) { EJ.jugadas++; EJ.bazas += r.bazas[0] || 0; if (r.bazas[0] === 5) EJ.cinco++; }
    if (r.julepes.includes(0)) EJ.julepes++;
    if (r.ganador === null && entra) EJ.empates++;
  }
  if (gano) { EJ.racha++; EJ.mejorRacha = Math.max(EJ.mejorRacha, EJ.racha); } else if (entra) EJ.racha = 0;
  EJ.fichas += yo.fichas - antes[0];
  EJ.maxFichas = Math.max(EJ.maxFichas, yo.fichas, antes[0]);
  // liga: tú y cada nivel de rival, fichas ganadas o perdidas por mano
  J.jug.forEach((p, i) => {
    if (i !== 0 && p.remoto) return;                       // las personas de otros móviles no entran en la liga de niveles
    const L = i === 0 ? 'yo' : 'n' + (p.nivel ?? 1), d = p.fichas - antes[i];
    EJ[`lg_${L}_m`]++; EJ[`lg_${L}_f`] += d; EJ[`lg_${L}_q`] += d * d;
    if (r.ganador === i) EJ[`lg_${L}_p`]++;
    if (r.julepes && r.julepes.includes(i)) EJ[`lg_${L}_j`]++;
    if (p.entra) EJ[`lg_${L}_e`]++;
  });
  guardarEJ(); subirNube();
}

/* ---------- Cuenta de Google: suma de todos los aparatos ---------- */
function otrosAparatosJ() {
  const c = window.Nube && window.Nube.usuario && window.__cuentaJ; if (!c) return [];
  const yo = localStorage.getItem('mc-aparato');
  return Object.entries(c).filter(([k]) => k !== yo).map(([, v]) => v || {});
}
const enCuentaJ = () => !!(window.Nube && window.Nube.usuario && window.__cuentaJ);
function sumar(lista) {
  const s = {};
  for (const e of lista) for (const [k, v] of Object.entries(e || {})) if (typeof v === 'number' && !LOCALES.includes(k))
    s[k] = MAXIMOS.includes(k) ? Math.max(s[k] || 0, v) : Math.round(((s[k] || 0) + v) * 100) / 100;
  return s;
}
function estCuentaJ() {
  const e = Object.assign({}, EJ0, sumar([EJ].concat(otrosAparatosJ())));
  e.desde = [EJ.desde].concat(otrosAparatosJ().map(o => o.desde)).filter(Boolean).sort()[0];
  return e;
}
// lo que se sube: este aparato dentro de «aparatos», y la suma pública para los récords
window.mezclarJulepe = (previo, yo) => {
  const rNube = (previo && previo.reinicios) || {}, rLoc = LS.get('mn-julepe-reinicios', {});
  if (rNube.est && rNube.est > (rLoc.est || 0)) { EJ = Object.assign({}, EJ0); guardarEJ(); rLoc.est = rNube.est; LS.set('mn-julepe-reinicios', rLoc); }
  const reinicios = { est: Math.max(rNube.est || 0, rLoc.est || 0) };
  const aparatos = Object.assign({}, previo && previo.aparatos);
  aparatos[yo] = Object.assign({}, LS.get(CLAVE_ESTAD_J(), EJ), { t: Date.now() });
  for (const [k, v] of Object.entries(aparatos)) if (k !== yo && v && reinicios.est && (v.t || 0) < reinicios.est) aparatos[k] = { t: v.t };
  const suma = sumar(Object.values(aparatos));
  const publicos = ['manos', 'entradas', 'platos', 'julepes', 'fichas', 'bazas', 'jugadas', 'cinco', 'mejorPlato', 'mejorRacha', 'maxFichas']
    .concat(Object.keys(EJ0).filter(k => /^lg_/.test(k)));
  return { nombre: (PREF.nombre || 'Sin nombre').slice(0, 24), avatar: miAvatar(), estad: Object.fromEntries(publicos.map(k => [k, suma[k] || 0])), aparatos, reinicios };
};

/* ---------- Mis estadísticas ---------- */
const pct = (a, b) => b ? Math.round(100 * a / b) + ' %' : '–';
const num1 = x => (x > 0 ? '+' : '') + x.toFixed(2).replace('.', ',');
function pintarLigaJ(e, nombres) {
  const NOM = Object.assign({ yo: '🙋 Tú', n0: '🟢 Fácil', n1: '🟡 Normal', n2: '🔴 Difícil', n3: '🧠 Experta' }, nombres || {});
  const filas = LIGA_J.filter(L => e[`lg_${L}_m`] > 0).map(L => {
    const n = e[`lg_${L}_m`], m = e[`lg_${L}_f`] / n, sd = Math.sqrt(Math.max(0, e[`lg_${L}_q`] / n - m * m));
    return { L, n, m, ic: n > 1 ? 1.96 * sd / Math.sqrt(n) : 99, p: e[`lg_${L}_p`] / n, j: e[`lg_${L}_j`] / Math.max(1, e[`lg_${L}_e`]), en: e[`lg_${L}_e`] / n };
  }).sort((a, b) => b.m - a.m);
  if (!filas.length) return '<div class="nota">Aún no hay manos. Juega unas cuantas y aquí verás qué nivel juega mejor.</div>';
  const pc = x => Math.round(x * 100) + ' %';
  return `<table class="liga"><tr><th>Quién</th><th>Manos</th><th>Fichas por mano</th><th>Entra</th><th>Platos</th><th>Julepe al entrar</th></tr>
    ${filas.map(f => `<tr><td>${NOM[f.L]}</td><td>${f.n}</td><td><b>${num1(f.m)}</b><small> ±${f.ic.toFixed(2).replace('.', ',')}</small>${f.n < 100 ? ' 🤏' : ''}</td><td>${pc(f.en)}</td><td>${pc(f.p)}</td><td>${pc(f.j)}</td></tr>`).join('')}</table>
    <div class="nota">Fichas ganadas o perdidas por mano: <b>cuanto más, mejor</b>. El ± es el margen de error: si dos se solapan, aún no se puede decir quién juega mejor. 🤏 = menos de 100 manos.</div>`;
}
function consejosJ(e) {
  const c = [];
  if (e.manos < 20) return ['Juega unas cuantas manos más y aquí te daré consejos según cómo juegas 😉'];
  const en = e.entradas / e.manos, ju = e.julepes / Math.max(1, e.jugadas), pl = e.platos / Math.max(1, e.entradas);
  if (en > 0.6 && ju > 0.3) c.push(`Entras en muchas manos (${pct(e.entradas, e.manos)}) y haces julepe en ${pct(e.julepes, e.jugadas)} de las que juegas: con manos sin triunfos ni ases, mejor pasar.`);
  else if (en < 0.25) c.push(`Pasas mucho (solo entras en ${pct(e.entradas, e.manos)}): con un as o un tres de triunfo, o dos triunfos buenos, suele compensar entrar.`);
  if (ju < 0.15 && pl < 0.35) c.push('Casi nunca te dan julepe, pero tampoco ganas muchos platos: puedes arriesgar un poco más.');
  if (pl >= 0.45) c.push(`¡Te llevas ${pct(e.platos, e.entradas)} de los platos en los que entras! 👏`);
  if (e.jugadas >= 10 && e.bazas / e.jugadas < 1.6) c.push('Haces pocas bazas cuando entras: en el cambio, suelta las cartas bajas que no son triunfo y guarda los triunfos y los ases.');
  if (e.relojAgotados > Math.max(3, e.manos * 0.05)) c.push(`Se te ha acabado el reloj ${e.relojAgotados} veces: si te agobia, prueba 8 s por turno o el modo ajedrez ♟️.`);
  if (e.cinco) c.push(`Has hecho las 5 bazas ${e.cinco} ${e.cinco === 1 ? 'vez' : 'veces'} 💪`);
  if (e.fichas > 0) c.push(`En total vas ganando ${e.fichas} fichas. ¡Sigue así!`);
  return c.length ? c : ['Juegas equilibrado: entras lo justo y no haces muchos julepes. 👍'];
}
function pintarEstadJ() {
  const e = estCuentaJ();
  const tile = (n, l, cls = '') => `<div class="tile ${cls}"><b>${n}</b><span>${l}</span></div>`;
  $('estadDatos').innerHTML = `
    <div class="grupo"><h3>🂠 Manos</h3><div class="tiles">
      ${tile(e.manos, 'jugadas')}${tile(pct(e.entradas, e.manos), 'en las que entras')}${tile(e.nadie, 'en las que nadie entró')}
      ${tile(e.jugadas ? (e.bazas / e.jugadas).toFixed(1).replace('.', ',') : '–', 'bazas por mano (cuando entras)')}${tile(e.cinco, 'con las 5 bazas 💪')}${tile(e.empates, 'empates')}
    </div></div>
    <div class="grupo"><h3>🍽️ Platos y julepes</h3><div class="tiles">
      ${tile(e.platos, 'platos ganados')}${tile(pct(e.platos, e.entradas), 'de los platos en que entras')}${tile(e.solos, 'ganados sin jugar')}
      ${tile(e.julepes, 'julepes 😅')}${tile(pct(e.julepes, e.jugadas), 'de julepe al jugar')}${tile(e.fichas > 0 ? '+' + e.fichas : e.fichas, e.fichas >= 0 ? 'fichas ganadas' : 'fichas perdidas', e.fichas >= 0 ? 'bien' : 'mal')}
    </div></div>
    <div class="grupo"><h3>🏅 Mis récords</h3><div class="tiles">
      ${tile(e.mejorPlato || '–', 'el plato más grande que te has llevado')}${tile(e.mejorRacha || '–', 'platos seguidos (mejor racha)')}${tile(e.maxFichas || '–', 'fichas máximas en una partida')}
    </div></div>
    <div class="grupo"><h3>🏆 Liga de niveles</h3>${pintarLigaJ(e)}</div>
    <div class="grupo"><h3>💡 Tus consejos</h3><ul class="consejos">${consejosJ(e).map(x => `<li>${x}</li>`).join('')}</ul>
      ${e.desde ? `<div class="nota">Desde el ${e.desde.split('-').reverse().join('/')}</div>` : ''}
      <div class="nota">${enCuentaJ() ? '☁️ Suma de todos tus aparatos con tu cuenta de Google' : NUBE_OK ? 'Solo de este aparato. Entra con Google para juntar las de todos tus aparatos.' : ''}</div></div>`;
}
$('bEstad').onclick = () => { ir('estad'); pintarEstadJ(); subirNube(); };
$('bBorrarEstad').onclick = () => ventana(`<h2>¿Empezar de cero?</h2><div class="sub">Se borran las estadísticas del julepe${enCuentaJ() ? ' de todos tus aparatos' : ''} (las del chinchón no se tocan).</div>`,
  [{ t: 'Sí, borrar', f: () => {
    EJ = Object.assign({}, EJ0); guardarEJ();
    if (enCuentaJ()) { const r = LS.get('mn-julepe-reinicios', {}); r.est = Date.now(); LS.set('mn-julepe-reinicios', r); window.__cuentaJ = null; subirNube(); }
    pintarEstadJ();
  } }, { t: 'No', clase: 'no' }]);
window.addEventListener('cuenta', () => {
  if (!$('estad').classList.contains('oculto')) pintarEstadJ();
  if (!$('inicio').classList.contains('oculto')) pintarInicio();
});

/* ---------- Google y récords de todos ---------- */
const NUBE_OK = /(^|\.)quinigrama\.github\.io$/.test(location.hostname) || location.hostname === 'localhost' || window.__nubePrueba;
function pintarNube() {
  const caja = $('nubeCaja'); if (!caja) return;
  caja.classList.toggle('oculto', !NUBE_OK);
  const u = window.Nube && window.Nube.usuario;
  $('bEntrar').classList.toggle('oculto', !!u);
  $('bRecords').classList.toggle('oculto', !u);
  $('nubeQuien').innerHTML = u ? `Sesión iniciada: ${esc(u.displayName || u.email || '')} · <a href="#" id="bSalirNube" style="color:var(--oro)">salir</a>` : '';
  const s = $('bSalirNube'); if (s) s.onclick = ev => { ev.preventDefault(); window.Nube.salir().then(() => { window.__cuentaJ = null; pintarNube(); }); };
}
window.addEventListener('nube', () => {
  const u = window.Nube && window.Nube.usuario;
  if (u && u.photoURL && PREF.fotoGoogle !== u.photoURL) { PREF.fotoGoogle = u.photoURL; guardarPref(); }
  pintarNube(); if (!$('records').classList.contains('oculto')) pintarRecordsJ();
});
$('bEntrar').onclick = async () => {
  if (!window.Nube) return aviso('Sin conexión ahora mismo 📵');
  try {
    aviso('Abriendo Google…'); await window.Nube.entrar(); try { localStorage.setItem('mc-nube', '1'); } catch (e) { }
    const u = window.Nube.usuario || {};
    if (u.photoURL) { PREF.fotoGoogle = u.photoURL; if (!PREF.avatar || /^letra:/.test(PREF.avatar)) PREF.avatar = 'google'; guardarPref(); }
    pintarNube(); pintarInicio(); subirNube(); recCache = null;
    aviso('¡Dentro! ☁️ Ya puedes ver los récords');
  } catch (e) { aviso(/popup/i.test(e && e.code || '') ? 'Se cerró la ventana de Google' : 'No se pudo entrar. ¿Hay internet?'); }
};
$('bRecords').onclick = () => { ir('records'); pintarRecordsJ(); };
let recOrden = 'platos', recCache = null;
const REC_TABS = [['platos', '🏆 Platos'], ['fichas', '🪙 Fichas'], ['pct', '% Platos'], ['cinco', '💪 5 bazas'], ['mejorPlato', '🍽️ Mayor plato'], ['julepes', '😅 Julepes']];
const avatarSeguro = k => (typeof k === 'string' && (PERSONAJES[k] || FOTO_OK.test(k) || /^letra:[^:<>"]{1,2}:#[0-9a-f]{6}$/i.test(k))) ? k : 'letra:?:#888888';
async function pintarRecordsJ() {
  $('recTabs').innerHTML = REC_TABS.map(([k, l]) => `<button data-rec="${k}" aria-pressed="${recOrden === k}">${l}</button>`).join('');
  $('recTabs').querySelectorAll('button').forEach(b => b.onclick = () => { recOrden = b.dataset.rec; pintarRecordsJ(); });
  const lista = $('recLista');
  if (!window.Nube || !window.Nube.usuario) { lista.innerHTML = '<div class="grupo">Entra con Google desde el inicio para ver los récords.</div>'; return; }
  if (!recCache) lista.innerHTML = '<div class="grupo">Cargando récords… ⏳</div>';
  try {
    if (!recCache || Date.now() - recCache.t > 30000) { await window.Nube.subir().catch(() => { }); recCache = { t: Date.now(), datos: await window.Nube.records() }; }
  } catch (e) { lista.innerHTML = '<div class="grupo">No se pudieron cargar los récords. ¿Hay internet? 📵</div>'; return; }
  const yo = window.Nube.usuario.uid;
  const filas = recCache.datos.filter(d => d.julepe && d.julepe.estad && d.julepe.estad.manos > 0).map(d => {
    const e = d.julepe.estad; return { id: d.id, nombre: d.nombre || d.julepe.nombre, avatar: avatarSeguro(d.avatar || d.julepe.avatar), e, pct: e.entradas ? Math.round(100 * e.platos / e.entradas) : 0 };
  });
  const asc = recOrden === 'julepes';
  const val = f => recOrden === 'pct' ? f.pct : recOrden === 'julepes' ? f.e.julepes / Math.max(1, f.e.jugadas) : (f.e[recOrden] || 0);
  filas.sort((a, b) => (asc ? val(a) - val(b) : val(b) - val(a)) || b.e.manos - a.e.manos);
  if (!filas.length) { lista.innerHTML = '<div class="grupo">Todavía no hay récords del julepe. ¡Juega unas manos y serás la primera! 🥇</div>'; return; }
  // liga global: todas las personas juntas frente a cada nivel de bots
  const g = {}; let gente = 0;
  for (const d of recCache.datos) {
    const e = d.julepe && d.julepe.estad; if (!e || !e.lg_yo_m) continue; gente++;
    for (const k of Object.keys(e)) if (/^lg_/.test(k)) g[k] = (g[k] || 0) + e[k];
  }
  const ligaGlobal = gente ? `<div class="grupo"><h3>🌍 Liga global de niveles</h3>${pintarLigaJ(g, { yo: `🙋 Personas (${gente})` })}</div>` : '';
  const medalla = k => ['🥇', '🥈', '🥉'][k] || (k + 1) + '.';
  const etiqueta = f => recOrden === 'pct' ? f.pct + ' %' : recOrden === 'julepes' ? pct(f.e.julepes, f.e.jugadas) : recOrden === 'fichas' && val(f) > 0 ? '+' + val(f) : val(f);
  lista.innerHTML = ligaGlobal + filas.slice(0, 50).map((f, k) => `<div class="recfila ${f.id === yo ? 'mia' : ''}">
      <span class="pos">${medalla(k)}</span><span class="avatar">${conInicial(f.nombre, () => avatarSVG(f.avatar))}</span>
      <span class="rnom">${esc(f.nombre || 'Sin nombre')}<small>${f.e.manos} manos · ${f.e.platos} platos</small></span>
      <b class="rval">${etiqueta(f)}</b></div>`).join('')
    + (asc ? '<div class="nota">En julepes gana quien menos hace (de las manos en que juega) 😉</div>' : '')
    + (recOrden === 'pct' ? '<div class="nota">% de los platos en los que entra.</div>' : '');
}
pintarNube();
