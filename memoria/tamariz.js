// Memoria de Naipes · 🎩 Baraja memorizada (modo Tamariz).
// La Mnemónica de Juan Tamariz (libro «Mnemonica», Hermetic Press, 2004) es un orden fijo de las 52 cartas francesas.
// Adaptación a la baraja española: ♣→bastos, ♥→copas, ♦→oros, ♠→espadas; A→as, J→sota, Q→caballo, K→rey.
// Los cuatro 10 franceses no existen en la española: se quitan y las demás conservan su orden (48 posiciones).
// Con la baraja de 40 se quitan también los 8 y los 9.
'use strict';
const MNEMONICA_FR = '4C 2H 7D 3C 4H 6D AS 5H 9S 2S QH 3D QC 8H 6S 5S 9H KC 2D JH 3S 8S 6H TC 5D KD 2C 3H 8D 5C KS JD 8C TS KH JC 7S TH AD 4S 7H 4D AC 9C JS QD 7C QS TD 6C AH 9D'.split(' ');
const FR_PALO = { C: 'b', H: 'c', D: 'o', S: 'e' }, FR_SIM = { C: '♣', H: '♥', D: '♦', S: '♠' };
const FR_NUM = { A: 1, J: 10, Q: 11, K: 12 };
// id español → { fr: '4♣', orig: posición en la Mnemónica original de 52 }
const TAM_INFO = {};
const MNEMONICA_ES = [];
MNEMONICA_FR.forEach((c, i) => {
  if (c[0] === 'T') return;
  const r = FR_NUM[c[0]] || +c[0], id = String(r).padStart(2, '0') + FR_PALO[c[1]];
  TAM_INFO[id] = { fr: (c[0] === 'A' ? 'A' : c[0]) + FR_SIM[c[1]], orig: i + 1 };
  MNEMONICA_ES.push(id);
});

/* ---------- El orden que se practica ---------- */
const PILA = () => {
  const ok = new Set(BARAJA());
  if (PM.pila === 'propio' && Array.isArray(PM.pilaPropia) && PM.pilaPropia.length) return PM.pilaPropia.filter(id => ok.has(id));
  return MNEMONICA_ES.filter(id => ok.has(id));
};
const nombrePila = () => PM.pila === 'propio' && (PM.pilaPropia || []).length ? 'Mi orden propio' : 'Mnemónica de Tamariz (española)';
const claveEstad = () => 'mn-memoria-pila-estad-' + (PM.pila === 'propio' && (PM.pilaPropia || []).length ? 'propio' : 'tamariz');
const posDe = id => PILA().indexOf(id) + 1;
const letrasNum = n => String(n).split('').map(d => PM.fon[d] || '?').join(' + ');

/* ---------- Pantalla principal del modo ---------- */
PINTAR.tamariz = () => {
  const P = PILA(), E = LS.get(claveEstad(), {});
  const flojas = P.filter(id => E[id] && E[id].mal).sort((a, b) => (E[b].mal - E[b].ok / 2) - (E[a].mal - E[a].ok / 2)).slice(0, 6);
  $('tamCuerpo').innerHTML = `
    <div class="grupo"><div class="tamCab">🎩 <b>${nombrePila()}</b><small>${P.length} cartas · cada carta tiene siempre la misma posición</small></div>
      <div class="seg">${[['tamariz', '🎩 Tamariz'], ['propio', '✏️ Mi orden']].map(([v, l]) => `<button data-pila="${v}" aria-pressed="${(PM.pila || 'tamariz') === v}">${l}</button>`).join('')}</div></div>
    <button class="grande" data-ir="tamEstudio" style="margin:0 auto 10px">📖 Estudiar el orden</button>
    <button class="secund" id="bTamPract" style="width:100%;margin-bottom:10px">🏋️ Practicar</button>
    <button class="secund" id="bTamAcaan" style="width:100%;margin-bottom:10px">🔮 Truco: cualquier carta en cualquier número</button>
    <button class="secund" data-ir="tamOrden" style="width:100%;margin-bottom:10px">✏️ Crear mi orden propio</button>
    ${flojas.length ? `<div class="grupo"><h3>😬 Tus cartas más flojas</h3><div class="flojas">${flojas.map(id => `<div>${htmlCarta(id)}<small>nº ${posDe(id)} · ❌${E[id].mal}</small></div>`).join('')}</div></div>` : ''}
    <div class="grupo reglas"><h3>💡 Cómo funciona</h3><ul>
      <li>Colocas la baraja en este orden <b>una vez</b> y lo aprendes de memoria: cada carta tiene su número fijo.</li>
      <li>Puedes <b>cortar</b> todas las veces que quieras: el orden se mantiene en círculo. Si ves la carta de abajo, sabes cuál está arriba.</li>
      <li>Para aprenderlo, une el <b>número</b> (con tu tabla fonética: 17 → ${esc(letrasNum(17))}) con el <b>personaje</b> de la carta en una escena.</li>
      <li>Adaptado de la baraja francesa de Tamariz: ♣ bastos, ♥ copas, ♦ oros, ♠ espadas; J sota, Q caballo, K rey; sin los 10. Su libro «Mnemonica» explica el método y más de cien juegos.</li>
    </ul></div>`;
  $('tamCuerpo').querySelectorAll('[data-pila]').forEach(e => e.onclick = () => {
    if (e.dataset.pila === 'propio' && !(PM.pilaPropia || []).length) return ir('tamOrden');
    PM.pila = e.dataset.pila; guardarPM(); PINTAR.tamariz();
  });
  $('bTamPract').onclick = () => ir('tamPractica');
  $('bTamAcaan').onclick = () => ir('tamPractica', 'acaan');
};

/* ---------- 📖 Estudiar: carta a carta o todo el orden ---------- */
let tamPos = LS.get('mn-memoria-pila-pos', 1), tamVista = 'una';
PINTAR.tamEstudio = () => {
  const P = PILA(); if (tamPos > P.length) tamPos = 1;
  LS.set('mn-memoria-pila-pos', tamPos);
  const notas = LS.get('mn-memoria-pila-notas', {});
  let h = `<div class="seg" style="margin-bottom:10px">${[['una', '🃏 Carta a carta'], ['todas', '🔢 Todo el orden']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${tamVista === v}">${l}</button>`).join('')}</div>`;
  if (tamVista === 'todas') {
    h += `<div class="rejNum">${P.map((id, i) => `<button class="celdaN" data-p="${i + 1}"><b>${i + 1}</b>${htmlCarta(id)}</button>`).join('')}</div>`;
  } else {
    const id = P[tamPos - 1], f = ficha(id), inf = TAM_INFO[id];
    h += `<div class="estudio">
      <div class="numGrande">${tamPos}<small>${esc(letrasNum(tamPos))}</small></div>
      ${htmlCarta(id, 'grandota volteada')}
      <div class="estTxt"><b>${nombreCarta(id)}</b>
        ${(f.personaje || '').trim() ? `<div class="persP">${fotoHTML(id, 'fotoAyuda')}${esc(f.personaje)}</div>` : `<small>Sin personaje: <a href="#" id="aFicha">añadir en su ficha</a></small>`}
        ${PM.pila !== 'propio' && inf ? `<small>Original de Tamariz: ${inf.fr} en el nº ${inf.orig}</small>` : ''}
      </div></div>
      <div class="opc"><div class="tit">🔗 Mi escena para el nº ${tamPos}</div><textarea id="tamNota" rows="3" placeholder="Une el número ${tamPos} (${esc(letrasNum(tamPos))}) con ${esc((f.personaje || '').trim() || nombreCarta(id))}…">${esc(notas[tamPos + ':' + id] || '')}</textarea></div>
      <div class="navFicha"><button id="bTamAnt">‹ Anterior</button><button id="bTamSig">Siguiente ›</button></div>`;
  }
  $('tamEstCuerpo').innerHTML = h;
  $('tamEstCuerpo').querySelectorAll('.seg [data-v]').forEach(e => e.onclick = () => { tamVista = e.dataset.v; PINTAR.tamEstudio(); });
  $('tamEstCuerpo').querySelectorAll('.celdaN').forEach(e => e.onclick = () => { tamPos = +e.dataset.p; tamVista = 'una'; PINTAR.tamEstudio(); window.scrollTo(0, 0); });
  if (tamVista === 'una') {
    const id = P[tamPos - 1];
    $('bTamAnt').onclick = () => { tamPos = tamPos > 1 ? tamPos - 1 : P.length; PINTAR.tamEstudio(); sonar('carta'); };
    $('bTamSig').onclick = () => { tamPos = tamPos < P.length ? tamPos + 1 : 1; PINTAR.tamEstudio(); sonar('carta'); };
    $('tamNota').oninput = () => { const n = LS.get('mn-memoria-pila-notas', {}); const v = $('tamNota').value.trim(); if (v) n[tamPos + ':' + id] = v; else delete n[tamPos + ':' + id]; LS.set('mn-memoria-pila-notas', n); };
    if ($('aFicha')) $('aFicha').onclick = e => { e.preventDefault(); ir('ficha', id); };
  }
};

/* ---------- 🏋️ Practicar (y 🔮 ACAAN) ---------- */
const EJER = [
  ['carta', '🃏 → 🔢 Carta → posición'], ['pos', '🔢 → 🃏 Posición → carta'],
  ['sig', '⏭️ La siguiente'], ['ant', '⏮️ La anterior'], ['mezcla', '🔀 Mezcla'], ['acaan', '🔮 Cualquier carta en cualquier número']
];
let TP = null;
const tpCfg = Object.assign({ ej: 'mezcla', rango: 0, orden: 'azar', n: 20 }, LS.get('mn-memoria-pila-cfg', {}));
PINTAR.tamPractica = ej => {
  if (ej) tpCfg.ej = ej;
  TP = null;
  const P = PILA(), bloques = [];
  for (let i = 0; i < P.length; i += 12) bloques.push([i + 1, Math.min(P.length, i + 12)]);
  if (tpCfg.rango > bloques.length) tpCfg.rango = 0;
  $('tamPrCuerpo').innerHTML = `<div class="grupo">
    <div class="opc"><div class="tit">Ejercicio</div><div class="seg">${EJER.map(([v, l]) => `<button data-c="ej" data-v='"${v}"' aria-pressed="${tpCfg.ej === v}">${l}</button>`).join('')}</div>
      <div class="nota">${{ carta: 'Te enseño una carta y dices su número.', pos: 'Te digo un número y eliges la carta.', sig: 'Te enseño una carta y eliges la que va detrás.', ant: 'Te enseño una carta y eliges la que va delante.', mezcla: 'De todo un poco.', acaan: 'Te piden una carta y un número: ¿cuántas cartas cortas (de arriba abajo) para que salga justo en ese número?' }[tpCfg.ej]}</div></div>
    <div class="opc"><div class="tit">¿Qué parte del orden?</div><div class="seg">${[[0, 'Todo']].concat(bloques.map((b, k) => [k + 1, `${b[0]}–${b[1]}`])).map(([v, l]) => `<button data-c="rango" data-v="${v}" aria-pressed="${tpCfg.rango === v}">${l}</button>`).join('')}</div></div>
    <div class="opc"><div class="tit">Orden</div><div class="seg">${[['azar', '🎲 Al azar (las flojas, más)'], ['seguido', '➡️ Seguido']].map(([v, l]) => `<button data-c="orden" data-v='"${v}"' aria-pressed="${tpCfg.orden === v}">${l}</button>`).join('')}</div></div>
    <div class="opc"><div class="tit">¿Cuántas preguntas?</div><div class="seg">${[10, 20, 48].map(v => `<button data-c="n" data-v="${v}" aria-pressed="${tpCfg.n === v}">${v}</button>`).join('')}</div></div>
    </div><button class="grande" id="bTpEmpezar" style="margin:auto">▶ Empezar</button>`;
  $('tamPrCuerpo').querySelectorAll('[data-c]').forEach(e => e.onclick = () => { tpCfg[e.dataset.c] = JSON.parse(e.dataset.v); LS.set('mn-memoria-pila-cfg', tpCfg); PINTAR.tamPractica(); });
  $('bTpEmpezar').onclick = () => empezarPractica(bloques[tpCfg.rango - 1]);
};
function empezarPractica(bloque) {
  const P = PILA(), E = LS.get(claveEstad(), {});
  let pos = [...Array(P.length).keys()].map(i => i + 1);
  if (bloque) pos = pos.filter(p => p >= bloque[0] && p <= bloque[1]);
  let lista = [];
  if (tpCfg.orden === 'seguido') while (lista.length < tpCfg.n) lista = lista.concat(pos);
  else while (lista.length < tpCfg.n) {   // al azar, con más peso para las que fallas
    const peso = p => { const x = E[P[p - 1]]; return x ? (1 + 2 * x.mal) / (1 + x.ok) : 1.2; };
    const tot = pos.reduce((a, p) => a + peso(p), 0); let r = Math.random() * tot, k = 0;
    while (k < pos.length - 1 && (r -= peso(pos[k])) > 0) k++;
    if (lista[lista.length - 1] !== pos[k] || pos.length === 1) lista.push(pos[k]);
  }
  const tipos = ['carta', 'pos', 'sig', 'ant'];
  TP = { P, preguntas: lista.slice(0, tpCfg.n).map(p => ({ p, tipo: tpCfg.ej === 'mezcla' ? tipos[Math.floor(Math.random() * 4)] : tpCfg.ej, n: 1 + Math.floor(Math.random() * P.length) })), q: 0, ok: 0, t0: Date.now() };
  pintarPreguntaTP();
}
let tTP = 0;
function pintarPreguntaTP() {
  if (TP.q >= TP.preguntas.length) return finPractica();
  const Q = TP.preguntas[TP.q], P = TP.P, id = P[Q.p - 1], L = P.length;
  Q.t = Date.now();
  const cab = `<div class="recInfo">Pregunta <b>${TP.q + 1}</b> de ${TP.preguntas.length} <small>· ✅ ${TP.ok}</small></div>`;
  let h = cab, modo;
  if (Q.tipo === 'carta') { h += `<div class="preguntaC">${htmlCarta(id)}<b>¿Qué número es el ${nombreCarta(id)}?</b></div>`; modo = 'num'; Q.sol = Q.p; }
  else if (Q.tipo === 'pos') { h += `<div class="pregunta">¿Qué carta es la <span class="numPreg">nº ${Q.p}</span>?</div>`; modo = 'carta'; Q.sol = id; }
  else if (Q.tipo === 'sig' || Q.tipo === 'ant') {
    const otro = Q.tipo === 'sig' ? P[Q.p % L] : P[(Q.p - 2 + L) % L];
    h += `<div class="preguntaC">${htmlCarta(id)}<b>¿Qué carta va ${Q.tipo === 'sig' ? 'detrás' : 'delante'} del ${nombreCarta(id)}?</b></div>`; modo = 'carta'; Q.sol = otro;
  } else {   // acaan: la carta id está en Q.p; tiene que salir en Q.n
    Q.sol = ((Q.p - Q.n) % L + L) % L;
    h += `<div class="acaan">🙋 «Piensa una carta… <b>el ${nombreCarta(id)}</b>. Y un número… <b>el ${Q.n}</b>».</div>
      <div class="preguntaC">${htmlCarta(id)}<b>¿Cuántas cartas cortas de arriba abajo para que salga la ${Q.n}ª?</b></div>`; modo = 'num';
  }
  h += modo === 'num' ? `<div class="teclado"><div class="pantallaN" id="pantN">&nbsp;</div>${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map(k => `<button data-k="${k}" class="${k === 'OK' ? 'si' : ''}">${k}</button>`).join('')}</div>` : '<div id="selCaja"></div>';
  $('tamPrCuerpo').innerHTML = h;
  if (modo === 'num') {
    let v = '';
    $('tamPrCuerpo').querySelectorAll('.teclado [data-k]').forEach(e => e.onclick = () => {
      const k = e.dataset.k;
      if (k === '⌫') v = v.slice(0, -1); else if (k === 'OK') { if (v !== '') responderTP(+v); return; } else if (v.length < 2) v += k;
      $('pantN').innerHTML = v || '&nbsp;';
    });
  } else selector($('selCaja'), c => responderTP(c));
}
function responderTP(r) {
  const Q = TP.preguntas[TP.q], P = TP.P, id = P[Q.p - 1], L = P.length, ok = r === Q.sol;
  Q.ok = ok; Q.dicho = r; Q.ms = Date.now() - Q.t;
  if (ok) TP.ok++;
  const E = LS.get(claveEstad(), {}), x = E[id] = E[id] || { ok: 0, mal: 0 };
  ok ? x.ok++ : x.mal++; LS.set(claveEstad(), E);
  sonar(ok ? 'chinchon' : 'raya'); if (!ok) vibrar('turno');
  let sol;
  if (Q.tipo === 'carta') sol = `El ${nombreCarta(id)} es la <b>nº ${Q.p}</b>${ok ? '' : ` <small>(dijiste ${r})</small>`}`;
  else if (Q.tipo === 'pos') sol = `La nº ${Q.p} es el <b>${nombreCarta(id)}</b>${ok ? '' : `<br><small>Dijiste: ${nombreCarta(r)} (es la nº ${posDe(r)})</small>`}`;
  else if (Q.tipo === 'sig' || Q.tipo === 'ant') sol = `${Q.tipo === 'sig' ? 'Detrás' : 'Delante'} del ${nombreCarta(id)} (nº ${Q.p}) va el <b>${nombreCarta(Q.sol)}</b> (nº ${posDe(Q.sol)})`;
  else sol = `El ${nombreCarta(id)} está en la nº ${Q.p}. Para que salga en la ${Q.n}ª hay que pasar <b>${Q.sol}</b> carta${Q.sol === 1 ? '' : 's'} de arriba abajo (${Q.p} − ${Q.n}${Q.p < Q.n ? ` + ${L}` : ''} = ${Q.sol}).${ok ? '' : ` <small>Dijiste ${r}.</small>`}`;
  const muestra = Q.tipo === 'carta' || Q.tipo === 'acaan' ? id : Q.sol;
  const f = ficha(muestra);
  $('tamPrCuerpo').innerHTML = `<div class="recInfo">Pregunta <b>${TP.q + 1}</b> de ${TP.preguntas.length} <small>· ${(Q.ms / 1000).toFixed(1).replace('.', ',')} s</small></div>
    <div class="veredicto ${ok ? 'bien' : 'mal'}">${ok ? '✅ ¡Bien!' : '❌ No'}</div>
    <div class="solucion">${htmlCarta(muestra)}<div>${sol}${(f.personaje || '').trim() ? `<div class="persP">${fotoHTML(muestra, 'fotoAyuda')}${esc(f.personaje)}</div>` : ''}</div></div>
    <button class="grande" id="bSigTP">${TP.q + 1 < TP.preguntas.length ? 'Siguiente →' : 'Ver el resultado'}</button>`;
  $('bSigTP').onclick = () => { clearTimeout(tTP); TP.q++; pintarPreguntaTP(); };
  clearTimeout(tTP); if (ok) tTP = setTimeout(() => { if (pantalla === 'tamPractica' && $('bSigTP')) $('bSigTP').click(); }, 1100);
}
function finPractica() {
  const n = TP.preguntas.length, pc = Math.round(100 * TP.ok / n);
  const media = TP.preguntas.reduce((a, q) => a + q.ms, 0) / n / 1000;
  const fall = TP.preguntas.filter(q => !q.ok);
  const h = LS.get('mn-memoria-pila-hist', []); h.unshift({ t: Date.now(), ej: tpCfg.ej, n, ok: TP.ok, media }); LS.set('mn-memoria-pila-hist', h.slice(0, 200));
  sonar(pc === 100 ? 'chinchon' : 'golpe');
  $('tamPrCuerpo').innerHTML = `<div class="premio">${pc === 100 ? '🏆' : pc >= 70 ? '👏' : '💪'}</div>
    <div class="tiles"><div class="tile ${pc === 100 ? 'bien' : ''}"><b>${TP.ok}/${n}</b><span>aciertos</span></div><div class="tile"><b>${pc}%</b><span>acierto</span></div><div class="tile"><b>${media.toFixed(1).replace('.', ',')} s</b><span>por respuesta</span></div></div>
    ${fall.length ? `<div class="grupo"><h3>Para repasar</h3>${fall.map(q => { const id = TP.P[q.p - 1]; return `<div class="filaRes ko"><span class="pos">${q.p}</span>${htmlCarta(id)}<span class="txt">${nombreCarta(id)}<small>${EJER.find(e => e[0] === q.tipo)[1]}</small></span></div>`; }).join('')}</div>` : ''}
    <button class="grande" id="bTpOtra" style="margin:14px auto">🔁 Otra vez</button>`;
  $('bTpOtra').onclick = () => PINTAR.tamPractica();
}

/* ---------- ✏️ Mi orden propio ---------- */
let ordNuevo = null;
PINTAR.tamOrden = () => {
  const actual = (PM.pilaPropia || []).filter(id => BARAJA().includes(id)), total = BARAJA().length;
  if (!ordNuevo) {
    $('tamOrdCuerpo').innerHTML = `<div class="grupo"><div class="nota" style="margin:0 0 10px">Puedes inventar tu propia baraja memorizada: eliges la carta de cada posición, del 1 al ${total}.</div>
      ${actual.length ? `<h3>Tu orden actual</h3><div class="rejNum">${actual.map((id, i) => `<div class="celdaN"><b>${i + 1}</b>${htmlCarta(id)}</div>`).join('')}</div>` : '<div class="nota">Aún no tienes orden propio.</div>'}</div>
      <button class="grande" id="bOrdMano" style="margin:0 auto 10px">✏️ Hacerlo carta a carta</button>
      <button class="secund" id="bOrdAzar" style="width:100%;margin-bottom:10px">🎲 Uno al azar</button>
      ${actual.length ? '<button class="secund" id="bOrdBorrar" style="width:100%">🗑️ Borrar mi orden (volver a Tamariz)</button>' : ''}`;
    $('bOrdMano').onclick = () => { ordNuevo = []; PINTAR.tamOrden(); };
    $('bOrdAzar').onclick = () => ventana('<h2>¿Crear un orden al azar?</h2>' + (actual.length ? '<div class="sub">Se cambia por el que tienes.</div>' : ''), [{ t: '🎲 Sí', f: () => guardarOrden(azar(BARAJA())) }, { t: 'No', clase: 'no' }]);
    if ($('bOrdBorrar')) $('bOrdBorrar').onclick = () => ventana('<h2>¿Borrar tu orden propio?</h2>', [{ t: '🗑️ Sí', f: () => { PM.pilaPropia = []; PM.pila = 'tamariz'; guardarPM(); PINTAR.tamOrden(); } }, { t: 'No', clase: 'no' }]);
    return;
  }
  const k = ordNuevo.length;
  $('tamOrdCuerpo').innerHTML = `<div class="recInfo">${k < total ? `¿Qué carta va en la <b>nº ${k + 1}</b>? <small>(de ${total})</small>` : '¡Completo!'}</div>
    <div class="tira" id="tiraO">${ordNuevo.map((id, i) => `<div class="tiraC"><small>${i + 1}</small>${htmlCarta(id)}</div>`).join('')}</div>
    <div class="filaBot"><button class="mini2" id="bOrdDes" ${k ? '' : 'disabled'}>↩ Deshacer</button><button class="mini2" id="bOrdCanc">✖ Cancelar</button><button class="mini2 si" id="bOrdOk" ${k === total ? '' : 'disabled'}>💾 Guardar</button></div>
    <div id="selCaja"></div>`;
  $('tiraO').scrollLeft = $('tiraO').scrollWidth;
  $('bOrdDes').onclick = () => { ordNuevo.pop(); PINTAR.tamOrden(); };
  $('bOrdCanc').onclick = () => { ordNuevo = null; PINTAR.tamOrden(); };
  $('bOrdOk').onclick = () => { const o = ordNuevo; ordNuevo = null; guardarOrden(o); };
  if (k < total) selector($('selCaja'), id => { ordNuevo.push(id); PINTAR.tamOrden(); }, new Set(ordNuevo));
};
function guardarOrden(o) {
  PM.pilaPropia = o; PM.pila = 'propio'; guardarPM();
  LS.del('mn-memoria-pila-estad-propio');
  aviso('Orden guardado ✅'); ir('tamariz');
}
