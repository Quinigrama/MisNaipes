// Memoria de Naipes · 📇 Mi baraja (las fichas), la ficha de cada carta, ajustes y copia de seguridad.
'use strict';

/* ---------- Mi baraja: todas las cartas con su personaje ---------- */
let paloBaraja = LS.get('mn-memoria-palo', 1);
PINTAR.baraja = () => {
  const b = BARAJA(), hechas = conPersonaje().length;
  $('barajaCuenta').innerHTML = `<b>${hechas}</b> de ${b.length} cartas tienen personaje`;
  $('barajaTabs').innerHTML = PALOS_M.map((p, s) => {
    const n = b.filter(id => carta(id).s === s && (ficha(id).personaje || '').trim()).length;
    return `<button data-s="${s}" aria-pressed="${s === paloBaraja}">${EMO_PALO[s]} ${p}<small style="display:block;font-size:13px;font-weight:600">${n}/${RANGOS().length}</small></button>`;
  }).join('');
  $('barajaTabs').querySelectorAll('button').forEach(e => e.onclick = () => { paloBaraja = +e.dataset.s; LS.set('mn-memoria-palo', paloBaraja); PINTAR.baraja(); });
  const tema = PM.temas[LETRA[paloBaraja]];
  $('barajaTema').innerHTML = tema ? `${EMO_PALO[paloBaraja]} <b>${esc(PALOS_M[paloBaraja])}</b>: ${esc(tema)}` : `${EMO_PALO[paloBaraja]} <b>${PALOS_M[paloBaraja]}</b>: sin tema (ponlo en ⚙️ Ajustes)`;
  $('barajaRejilla').innerHTML = b.filter(id => carta(id).s === paloBaraja).map(id => {
    const f = ficha(id), nom = (f.personaje || '').trim();
    return `<button class="celda ${nom ? 'hecha' : ''}" data-id="${id}">${htmlCarta(id)}${FOTO_URL[id] ? `<img class="miniFoto" src="${FOTO_URL[id]}" alt="">` : ''}<span class="cnom">${nom ? esc(nom) : '＋ Añadir'}</span></button>`;
  }).join('');
  $('barajaRejilla').querySelectorAll('.celda').forEach(e => e.onclick = () => ir('ficha', e.dataset.id));
};

/* ---------- La ficha de una carta ---------- */
let fichaId = null, tGuardar = null;
PINTAR.ficha = id => {
  fichaId = id || fichaId || '01o';
  const f = ficha(fichaId), p = pista(fichaId), c = carta(fichaId);
  $('fichaTit').textContent = nombreCarta(fichaId).replace(/^./, m => m.toUpperCase());
  $('fichaCarta').innerHTML = htmlCarta(fichaId, 'grandota');
  pintarFotoFicha();
  $('fichaPista').innerHTML = `<div>${EMO_PALO[c.s]} <b>${PALOS_M[c.s]}</b>${p.tema ? ` → ${esc(p.tema)}` : ''}</div><div>🔤 <b>${p.num}</b> → ${esc(p.letras)}</div>`;
  $('fPersonaje').value = f.personaje || '';
  $('fRelato').value = f.relato || '';
  pintarBuscar();
};
function pintarFotoFicha() {
  const hay = !!FOTO_URL[fichaId];
  $('fichaFoto').innerHTML = hay ? `<img src="${FOTO_URL[fichaId]}" alt="">` : '<span>📷<br>Sin foto</span>';
  $('bQuitarFoto').classList.toggle('oculto', !hay);
}
function pintarBuscar() {
  const n = $('fPersonaje').value.trim();
  $('bBuscarFoto').classList.toggle('oculto', !n);
  $('bBuscarFoto').href = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(n);
}
function guardarYa() {
  clearTimeout(tGuardar); tGuardar = null;
  if (!fichaId) return;
  guardarFicha(fichaId, { personaje: $('fPersonaje').value.trim(), relato: $('fRelato').value.trim() });
}
const guardarLuego = () => { clearTimeout(tGuardar); tGuardar = setTimeout(guardarYa, 500); };
$('fPersonaje').oninput = () => { guardarLuego(); pintarBuscar(); };
$('fRelato').oninput = guardarLuego;
window.addEventListener('pagehide', () => { if (tGuardar) guardarYa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && tGuardar) guardarYa(); });
function moverFicha(d) {
  guardarYa();
  const b = BARAJA(), k = b.indexOf(fichaId);
  PINTAR.ficha(b[(k + d + b.length) % b.length]);
  window.scrollTo(0, 0);
}
$('bFichaAnt').onclick = () => moverFicha(-1);
$('bFichaSig').onclick = () => moverFicha(1);
$('bFichaVolver').onclick = () => { guardarYa(); paloBaraja = carta(fichaId).s; ir('baraja'); };
async function ponerFoto(input) {
  const file = input.files && input.files[0]; input.value = '';
  if (!file) return;
  try { const blob = await reducirFoto(file); await FOTOS.put(fichaId, blob); guardarFicha(fichaId, {}); pintarFotoFicha(); aviso('Foto guardada 📸'); }
  catch (e) { aviso('No se pudo guardar la foto 😕'); }
}
$('inFoto').onchange = () => ponerFoto($('inFoto'));
$('inCamara').onchange = () => ponerFoto($('inCamara'));
$('bQuitarFoto').onclick = () => ventana('<h2>¿Quitar la foto?</h2>', [
  { t: '🗑️ Sí, quitarla', f: async () => { await FOTOS.del(fichaId); guardarFicha(fichaId, {}); pintarFotoFicha(); } },
  { t: 'No', clase: 'no' }]);
$('fichaFoto').onclick = () => { if (FOTO_URL[fichaId]) verFoto(fichaId); else $('inFoto').click(); };
function verFoto(id) {
  const f = ficha(id);
  ventana(`<h2>${esc(f.personaje || nombreCarta(id))}</h2><img src="${FOTO_URL[id]}" alt="" style="display:block;max-width:100%;max-height:60vh;margin:0 auto;border-radius:14px">`, [{ t: 'Cerrar', clase: 'no' }]);
}

/* ---------- Ajustes ---------- */
const OPC_ASPECTO = [
  { k: 'naipes', t: 'Naipes', op: [['clasicas', 'Clásicos'], ['castellana', 'Castellana'], ['dibujo', 'Dibujados']] },
  { k: 'indices', t: 'Números grandes en los naipes', op: [[true, 'Sí'], [false, 'No']] },
  { k: 'tapete', t: 'Tapete', op: [['verde', '🟩 Verde'], ['azul', '🟦 Azul'], ['granate', '🟥 Granate'], ['madera', '🟫 Madera'], ['noche', '⬛ Noche']] },
  { k: 'dibujo', t: 'Dibujo del tapete', op: [['A', 'A · Liso'], ['B', 'B · Muy suave'], ['C', 'C · Suave'], ['D', 'D · Marcado']] },
  { k: 'sonido', t: 'Sonido 🔊', op: [[0, 'No'], [1, 'Sí']] },
  { k: 'vibrar', t: 'Vibración', op: [[true, 'Sí'], [false, 'No']] }
];
const seg = (k, v, op, attr = 'data-k') => `<div class="seg">${op.map(([x, l]) => `<button ${attr}="${k}" data-v='${JSON.stringify(x)}' aria-pressed="${v === x}">${l}</button>`).join('')}</div>`;
PINTAR.ajustes = () => {
  let h = `<div class="grupo"><h3>🎭 Tema de cada palo</h3><div class="nota" style="margin:0 0 8px">Qué tipo de personajes pones en cada palo. Te lo recordamos al rellenar las fichas.</div>`;
  h += PALOS_M.map((p, s) => `<div class="opc"><div class="tit">${EMO_PALO[s]} ${p}</div><input data-tema="${LETRA[s]}" value="${esc(PM.temas[LETRA[s]])}" placeholder="Ej.: actores, cantantes…"></div>`).join('');
  h += `</div><div class="grupo"><h3>🔤 Mi tabla fonética</h3><div class="nota" style="margin:0 0 8px">Las letras de cada cifra. El 12 (rey) se lee 1 + 2.</div><div class="fon">`;
  for (let d = 0; d <= 9; d++) h += `<label><b>${d}</b><input data-fon="${d}" value="${esc(PM.fon[d])}"></label>`;
  h += `</div></div><div class="grupo"><h3>🃏 La baraja</h3><div class="opc"><div class="tit">Cartas</div>${seg('baraja', PM.baraja, [[48, '48 (con 8 y 9)'], [40, '40 (sin 8 ni 9)']], 'data-m')}</div></div>`;
  h += `<div class="grupo"><h3>🎨 Cómo se ve</h3><div class="nota" style="margin:0 0 8px">Igual que en Mi Chinchorro y el julepe (si lo cambias aquí, cambia allí también).</div>`;
  h += OPC_ASPECTO.map(o => `<div class="opc"><div class="tit">${o.t}</div>${seg(o.k, PREF[o.k], o.op)}</div>`).join('');
  h += `</div><div class="grupo"><h3>💾 Copia de seguridad</h3><div class="nota" style="margin:0 0 10px">Tus fichas y fotos solo están en este móvil. Guarda una copia de vez en cuando (y para pasarlas a otro móvil).</div>
    <button class="secund" id="bExportar" style="width:100%">⬇️ Guardar copia</button><div style="height:8px"></div>
    <button class="secund" id="bImportar" style="width:100%">⬆️ Recuperar una copia</button></div>`;
  $('opciones').innerHTML = h;
  $('opciones').querySelectorAll('[data-tema]').forEach(e => e.oninput = () => { PM.temas[e.dataset.tema] = e.value; guardarPM(); });
  $('opciones').querySelectorAll('[data-fon]').forEach(e => e.oninput = () => { PM.fon[e.dataset.fon] = e.value; guardarPM(); });
  $('opciones').querySelectorAll('[data-m]').forEach(e => e.onclick = () => { PM[e.dataset.m] = JSON.parse(e.dataset.v); if (PM.n > BARAJA().length) PM.n = BARAJA().length; guardarPM(); PINTAR.ajustes(); });
  $('opciones').querySelectorAll('[data-k]').forEach(e => e.onclick = () => { PREF[e.dataset.k] = JSON.parse(e.dataset.v); guardarPref(); aplicarTema(); PINTAR.ajustes(); });
  $('bExportar').onclick = exportar;
  $('bImportar').onclick = () => $('inCopia').click();
};
$('inCopia').onchange = () => { const f = $('inCopia').files[0]; $('inCopia').value = ''; if (f) importar(f); };

const blobA64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
async function exportar() {
  const fotos = {};
  for (const id of Object.keys(FOTO_URL)) { try { const b = await FOTOS.get(id); if (b) fotos[id] = await blobA64(b); } catch (e) { } }
  const datos = { app: 'memoria-de-naipes', v: 1, t: Date.now(), pref: PM, fichas: FICHAS, fotos, historial: LS.get('mn-memoria-historial', []), repaso: LS.get('mn-memoria-repaso', {}), notasPila: LS.get('mn-memoria-pila-notas', {}) };
  const blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
  const nombre = `memoria-de-naipes-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], nombre, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Memoria de Naipes' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  aviso('Copia guardada en Descargas 💾');
}
async function importar(file) {
  let d;
  try { d = JSON.parse(await file.text()); if (d.app !== 'memoria-de-naipes') throw 0; } catch (e) { return aviso('Ese archivo no es una copia de Memoria de Naipes'); }
  const n = Object.keys(d.fichas || {}).length;
  ventana(`<h2>¿Recuperar la copia?</h2><div class="sub">Del ${fmtFecha(d.t)}: ${n} fichas y ${Object.keys(d.fotos || {}).length} fotos.<br>Lo que tengas ahora en esas cartas se cambiará por lo de la copia.</div>`, [
    { t: '⬆️ Sí, recuperar', f: async () => {
      Object.assign(FICHAS, d.fichas || {}); LS.set('mn-memoria-fichas', FICHAS);
      if (d.pref) { PM = Object.assign({}, DEF_M, d.pref); PM.temas = Object.assign({}, DEF_M.temas, PM.temas); PM.fon = Object.assign({}, DEF_M.fon, PM.fon); guardarPM(); }
      if (Array.isArray(d.historial)) { const h = LS.get('mn-memoria-historial', []), ya = new Set(h.map(x => x.t)); LS.set('mn-memoria-historial', h.concat(d.historial.filter(x => !ya.has(x.t))).sort((a, b) => b.t - a.t).slice(0, 300)); }
      if (d.notasPila) LS.set('mn-memoria-pila-notas', Object.assign(LS.get('mn-memoria-pila-notas', {}), d.notasPila));
      if (d.repaso) LS.set('mn-memoria-repaso', Object.assign(LS.get('mn-memoria-repaso', {}), d.repaso));
      for (const [id, u] of Object.entries(d.fotos || {})) { try { await FOTOS.put(id, await (await fetch(u)).blob()); } catch (e) { } }
      aviso('¡Copia recuperada! ✅'); PINTAR.ajustes();
    } }, { t: 'No', clase: 'no' }]);
}
