// Memoria de Naipes · ⏱️ el test (como mnemotecnia.es/testnaipes): se eligen las cartas y el tiempo,
// se ven una a una con su posición y después se recuerdan: ordenándolas, contestando preguntas o tecleándolas.
'use strict';
let T = null;   // el test en marcha: { cartas, n, seg, modo, ayuda, i, t0, tMem, tRec0, resp, preguntas, q }
let tMem = null;
const MODOS = [['ordenar', '🔢 Ordenarlas'], ['preguntas', '❓ Preguntas'], ['teclear', '⌨️ Teclearlas']];
const NOM_MODO = { ordenar: 'Ordenar', preguntas: 'Preguntas', teclear: 'Teclear' };

/* ---------- Preparar el test ---------- */
PINTAR.testcfg = () => {
  const total = BARAJA().length;
  const ns = [5, 10, 15, 20, 30].filter(n => n < total).concat([total]);
  if (!ns.includes(PM.n)) PM.n = Math.min(PM.n, total);
  let h = `<div class="grupo"><div class="opc"><div class="tit">¿Cuántas cartas?</div><div class="seg">${ns.map(n => `<button data-c="n" data-v="${n}" aria-pressed="${PM.n === n}">${n === total ? `Todas (${n})` : n}</button>`).join('')}</div>
    <div class="otra">Otra cantidad: <input id="nOtra" type="number" min="2" max="${total}" inputmode="numeric" value="${ns.includes(PM.n) ? '' : PM.n}" placeholder="2–${total}"></div></div>`;
  h += `<div class="opc"><div class="tit">Tiempo para cada carta</div><div class="seg">${[[0, 'Sin límite'], [2, '2 s'], [3, '3 s'], [5, '5 s'], [8, '8 s'], [10, '10 s']].map(([v, l]) => `<button data-c="seg" data-v="${v}" aria-pressed="${PM.seg === v}">${l}</button>`).join('')}</div>
    <div class="nota">${PM.seg ? 'Pasa sola cuando se acaba el tiempo (si la tocas, pasa antes).' : 'Cada carta se queda hasta que la tocas.'}</div></div>`;
  h += `<div class="opc"><div class="tit">Al terminar, ¿cómo las recuerdas?</div><div class="seg">${MODOS.map(([v, l]) => `<button data-c="modo" data-v='"${v}"' aria-pressed="${PM.modo === v}">${l}</button>`).join('')}</div>
    <div class="nota">${{ ordenar: 'Tocas las cartas en el orden en que salieron.', preguntas: '«¿Cuál era la carta nº 5?», «¿En qué posición salió el 2 de copas?»…', teclear: 'Las escribes abreviadas: 2c, ao (as de oros), se (sota de espadas), cb (caballo de bastos), ro (rey de oros)…' }[PM.modo]}</div></div>`;
  h += `<div class="opc"><div class="tit">Ayuda mientras las miras</div><div class="seg">${[[0, 'Sin ayuda'], [1, 'Ver el personaje']].map(([v, l]) => `<button data-c="ayuda" data-v="${v}" aria-pressed="${PM.ayuda === v}">${l}</button>`).join('')}</div></div></div>`;
  $('cfgCuerpo').innerHTML = h;
  $('cfgCuerpo').querySelectorAll('[data-c]').forEach(e => e.onclick = () => { PM[e.dataset.c] = JSON.parse(e.dataset.v); guardarPM(); PINTAR.testcfg(); });
  $('nOtra').onchange = () => { const v = Math.max(2, Math.min(total, Math.round(+$('nOtra').value || 0))); if (v) { PM.n = v; guardarPM(); PINTAR.testcfg(); } };
  const sinP = conPersonaje().length;
  $('cfgNota').textContent = sinP < total ? `💡 Tienes ${sinP} de ${total} cartas con personaje. Puedes hacer el test igual, pero con todas las fichas rellenas es más fácil.` : '';
};

$('bEmpezar').onclick = () => {
  const n = Math.min(PM.n, BARAJA().length);
  T = { cartas: azar(BARAJA()).slice(0, n), n, seg: PM.seg, modo: PM.modo, ayuda: PM.ayuda, i: -1, resp: [] };
  ir('memorizar');
  cuentaAtras(3);
};

/* ---------- Mirar las cartas ---------- */
function cuentaAtras(k) {
  $('memInfo').textContent = 'Prepárate…';
  $('memCarta').innerHTML = `<div class="cuenta">${k}</div>`;
  $('memAyuda').innerHTML = ''; $('memBarra').style.visibility = 'hidden'; $('bMemSig').classList.add('oculto');
  sonar('turno');
  tMem = setTimeout(() => k > 1 ? cuentaAtras(k - 1) : (T.t0 = Date.now(), siguienteCarta()), 800);
}
function siguienteCarta() {
  clearTimeout(tMem);
  if (!T || pantalla !== 'memorizar') return;
  T.i++;
  if (T.i >= T.n) { T.tMem = Date.now() - T.t0; T.tRec0 = Date.now(); sonar('golpe'); return ir('recordar'); }
  const id = T.cartas[T.i];
  $('memInfo').innerHTML = `Carta <b>${T.i + 1}</b> de ${T.n}`;
  $('memCarta').innerHTML = htmlCarta(id, 'grandota volteada');
  $('memPos').textContent = T.i + 1;
  if (T.ayuda) {
    const f = ficha(id);
    $('memAyuda').innerHTML = (f.personaje || '').trim() ? `${fotoHTML(id, 'fotoAyuda')}<b>${esc(f.personaje)}</b>` : `<span style="opacity:.75">${esc(pistaTxt(id))}</span>`;
  } else $('memAyuda').innerHTML = '';
  $('bMemSig').classList.remove('oculto');
  $('bMemSig').textContent = T.i + 1 < T.n ? 'Siguiente ›' : '¡Ya está! ›';
  sonar('carta');
  const barra = $('memBarra').firstElementChild;
  if (T.seg) {
    $('memBarra').style.visibility = 'visible';
    barra.style.transition = 'none'; barra.style.width = '100%';
    void barra.offsetWidth;
    barra.style.transition = `width ${T.seg}s linear`; barra.style.width = '0%';
    tMem = setTimeout(siguienteCarta, T.seg * 1000);
  } else $('memBarra').style.visibility = 'hidden';
}
$('memCarta').onclick = () => { if (T && T.i >= 0) siguienteCarta(); };
$('bMemSig').onclick = () => siguienteCarta();
function SALIR_TEST() { clearTimeout(tMem); }
$('bMemParar').onclick = () => clearTimeout(tMem) || ventana('<h2>¿Dejar el test?</h2>', [{ t: 'Sí, dejarlo', f: () => { T = null; ir('inicio'); } }, { t: 'No, seguir', clase: 'no', f: () => { if (T && T.i < 0) cuentaAtras(3); else if (T && T.seg) { T.i--; siguienteCarta(); } } }]);

/* ---------- Elegir una carta: pestañas de palo + sus cartas ---------- */
let paloSel = 0;
function selector(caja, alElegir, usadas = new Set()) {
  const pinta = () => {
    caja.innerHTML = `<div class="seg palos">${PALOS_M.map((p, s) => `<button data-s="${s}" aria-pressed="${s === paloSel}">${EMO_PALO[s]}<small>${p}</small></button>`).join('')}</div>
      <div class="rejSel">${BARAJA().filter(id => carta(id).s === paloSel).map(id => `<button class="selC ${usadas.has(id) ? 'usada' : ''}" data-id="${id}" ${usadas.has(id) ? 'disabled' : ''}>${htmlCarta(id)}</button>`).join('')}</div>`;
    caja.querySelectorAll('[data-s]').forEach(e => e.onclick = () => { paloSel = +e.dataset.s; pinta(); });
    caja.querySelectorAll('.selC').forEach(e => e.onclick = () => { sonar('carta'); alElegir(e.dataset.id); });
  };
  pinta();
}

/* ---------- Recordar ---------- */
PINTAR.recordar = () => {
  $('recModo').textContent = { ordenar: '🔢 ¿En qué orden salieron?', preguntas: '❓ Preguntas', teclear: '⌨️ Escríbelas en orden' }[T.modo];
  if (T.modo === 'preguntas') {
    const pos = azar([...Array(T.n).keys()]).slice(0, Math.min(T.n, 10));
    T.preguntas = pos.map(k => ({ k, tipo: Math.random() < 0.5 ? 'carta' : 'pos' }));
    T.q = 0;
    return pintarPregunta();
  }
  if (T.modo === 'teclear') return pintarTeclear();
  pintarOrdenar();
};

// 🔢 Ordenar
function pintarOrdenar() {
  const k = T.resp.length, lleno = k >= T.n;
  $('recCuerpo').innerHTML = `
    <div class="recInfo">${lleno ? '¡Ya están todas! Corrige cuando quieras.' : `¿Cuál fue la carta <b>nº ${k + 1}</b>? <small>(de ${T.n})</small>`}</div>
    <div class="tira" id="tira">${T.resp.map((id, i) => `<div class="tiraC"><small>${i + 1}</small>${id ? htmlCarta(id) : '<div class="carta nose">?</div>'}</div>`).join('')}${lleno ? '' : `<div class="tiraC sig"><small>${k + 1}</small><div class="vacio"></div></div>`}</div>
    <div class="filaBot"><button class="mini2" id="bDeshacer" ${k ? '' : 'disabled'}>↩ Deshacer</button><button class="mini2" id="bNoSe" ${lleno ? 'disabled' : ''}>🤷 No me acuerdo</button><button class="mini2 si" id="bCorregir">✅ Corregir</button></div>
    <div id="selCaja" class="${lleno ? 'oculto' : ''}"></div>`;
  const tira = $('tira'); tira.scrollLeft = tira.scrollWidth;
  $('bDeshacer').onclick = () => { T.resp.pop(); pintarOrdenar(); };
  $('bNoSe').onclick = () => { T.resp.push(null); pintarOrdenar(); };
  $('bCorregir').onclick = () => {
    if (T.resp.length < T.n) ventana(`<h2>¿Corregir ya?</h2><div class="sub">Te faltan ${T.n - T.resp.length} cartas: contarán como falladas.</div>`, [{ t: '✅ Sí, corregir', f: corregir }, { t: 'No, sigo', clase: 'no' }]);
    else corregir();
  };
  if (!lleno) selector($('selCaja'), id => { T.resp.push(id); pintarOrdenar(); }, new Set(T.resp.filter(Boolean)));
}

// ❓ Preguntas
function pintarPregunta() {
  const P = T.preguntas[T.q], real = T.cartas[P.k];
  let h = `<div class="recInfo">Pregunta <b>${T.q + 1}</b> de ${T.preguntas.length}</div>`;
  if (P.tipo === 'carta') {
    h += `<div class="pregunta">¿Cuál era la carta <b>nº ${P.k + 1}</b>?</div><div id="selCaja"></div>`;
  } else {
    h += `<div class="pregunta">¿En qué posición salió…</div><div class="preguntaC">${htmlCarta(real)}<b>${nombreCarta(real)}</b></div>
      <div class="numeros">${[...Array(T.n).keys()].map(i => `<button data-p="${i}">${i + 1}</button>`).join('')}</div>`;
  }
  $('recCuerpo').innerHTML = h;
  const responder = (ok, dicho) => {
    P.ok = ok; P.dicho = dicho;
    sonar(ok ? 'chinchon' : 'raya'); if (!ok) vibrar('turno');
    const sol = P.tipo === 'carta' ? `La nº ${P.k + 1} era el <b>${nombreCarta(real)}</b>` : `El ${nombreCarta(real)} salió en la posición <b>${P.k + 1}</b>`;
    const f = ficha(real);
    $('recCuerpo').innerHTML = `<div class="recInfo">Pregunta <b>${T.q + 1}</b> de ${T.preguntas.length}</div>
      <div class="veredicto ${ok ? 'bien' : 'mal'}">${ok ? '✅ ¡Bien!' : '❌ No'}</div>
      <div class="solucion">${htmlCarta(real)}<div>${sol}${!ok && P.tipo === 'carta' && dicho ? `<br><small>Dijiste: ${nombreCarta(dicho)}</small>` : ''}${!ok && P.tipo === 'pos' ? `<br><small>Dijiste: la ${dicho + 1}</small>` : ''}
      ${(f.personaje || '').trim() ? `<div class="persP">${fotoHTML(real, 'fotoAyuda')}${esc(f.personaje)}</div>` : ''}</div></div>
      <button class="grande" id="bSigPreg">${T.q + 1 < T.preguntas.length ? 'Siguiente →' : 'Ver el resultado'}</button>`;
    $('bSigPreg').onclick = () => { T.q++; if (T.q < T.preguntas.length) pintarPregunta(); else corregir(); };
  };
  if (P.tipo === 'carta') selector($('selCaja'), id => responder(id === real, id));
  else $('recCuerpo').querySelectorAll('[data-p]').forEach(e => e.onclick = () => responder(+e.dataset.p === P.k, +e.dataset.p));
}

// ⌨️ Teclear: «2c 5o se ao rb»
const PAL_TXT = { o: 0, oro: 0, oros: 0, c: 1, copa: 1, copas: 1, e: 2, espada: 2, espadas: 2, b: 3, basto: 3, bastos: 3 };
const NUM_TXT = { a: 1, as: 1, s: 10, so: 10, sota: 10, c: 11, ca: 11, cab: 11, caballo: 11, r: 12, re: 12, rey: 12 };
function leerCartas(txt) {
  const t = txt.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\bde\b/g, ' ');
  const re = /(\d{1,2}|caballo|sota|rey|cab|as|so|ca|re|a|s|c|r)\s*(oros|oro|copas|copa|espadas|espada|bastos|basto|o|c|e|b)(?![a-z])/g;
  const out = []; let m, resto = t;
  while ((m = re.exec(t))) {
    const r = /\d/.test(m[1]) ? +m[1] : NUM_TXT[m[1]], s = PAL_TXT[m[2]];
    out.push(RANGOS().includes(r) ? idDe(r, s) : '!' + m[0].trim());
    resto = resto.replace(m[0], ' ');
  }
  const raro = resto.replace(/[\s,;.\-\/]+/g, ' ').trim();
  return { cartas: out, raro };
}
function pintarTeclear() {
  $('recCuerpo').innerHTML = `
    <div class="recInfo">Escribe las ${T.n} cartas en orden, separadas por espacios</div>
    <textarea id="tecla" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="2c 5o se ao rb…">${esc(T.texto || '')}</textarea>
    <div class="nota">a = as · s = sota · c = caballo · r = rey · o, c, e, b = oros, copas, espadas, bastos</div>
    <div class="tira chica" id="tiraT"></div><div class="nota" id="teclaRaro" style="color:#ffb4a6"></div>
    <button class="grande" id="bCorregirT" style="margin:12px auto 0">✅ Corregir</button>`;
  const ver = () => {
    T.texto = $('tecla').value;
    const { cartas, raro } = leerCartas(T.texto);
    $('tiraT').innerHTML = cartas.map((id, i) => `<div class="tiraC"><small>${i + 1}</small>${id[0] === '!' ? `<div class="carta nose">${esc(id.slice(1))}</div>` : htmlCarta(id)}</div>`).join('');
    $('teclaRaro').textContent = (raro ? `No entiendo: «${raro}». ` : '') + (cartas.some(id => id[0] === '!') ? 'Hay alguna carta que no está en tu baraja. ' : '') + (cartas.length ? `Llevas ${cartas.length} de ${T.n}.` : '');
    T.resp = cartas.map(id => id[0] === '!' ? null : id);
  };
  $('tecla').oninput = ver; ver();
  setTimeout(() => $('tecla').focus(), 200);
  $('bCorregirT').onclick = () => {
    if (T.resp.length < T.n) ventana(`<h2>¿Corregir ya?</h2><div class="sub">Has escrito ${T.resp.length} de ${T.n}: las que faltan cuentan como falladas.</div>`, [{ t: '✅ Sí, corregir', f: corregir }, { t: 'No, sigo', clase: 'no' }]);
    else corregir();
  };
}

/* ---------- Corregir y guardar ---------- */
function corregir() {
  const tRec = Date.now() - T.tRec0;
  let ok, total, seguidas;
  if (T.modo === 'preguntas') { total = T.preguntas.length; ok = T.preguntas.filter(p => p.ok).length; seguidas = null; }
  else {
    total = T.n; ok = T.cartas.filter((id, i) => T.resp[i] === id).length;
    seguidas = T.cartas.findIndex((id, i) => T.resp[i] !== id); if (seguidas < 0) seguidas = T.n;
  }
  const r = { t: Date.now(), n: T.n, seg: T.seg, modo: T.modo, ayuda: T.ayuda, ok, total, seguidas, tMem: T.tMem, tRec };
  const h = LS.get('mn-memoria-historial', []); h.unshift(r); LS.set('mn-memoria-historial', h.slice(0, 300));
  T.res = r;
  ir('resultado');
}

PINTAR.resultado = () => {
  const r = T.res, perfecto = r.ok === r.total, pc = Math.round(100 * r.ok / r.total);
  sonar(perfecto ? 'chinchon' : 'golpe');
  const h = LS.get('mn-memoria-historial', []).slice(1).filter(x => x.n === r.n && x.modo === r.modo);
  const mejor = h.length ? Math.max(...h.map(x => x.ok / x.total)) : -1;
  const record = h.length && r.ok / r.total > mejor;
  let html = `<div class="premio">${perfecto ? '🏆' : pc >= 70 ? '👏' : pc >= 40 ? '💪' : '🧠'}</div>
    <h2 style="text-align:center;margin:0 0 4px">${perfecto ? '¡Perfecto!' : pc >= 70 ? '¡Muy bien!' : pc >= 40 ? 'Vas bien' : 'A seguir entrenando'}</h2>
    ${record ? '<div class="invita">🎉 ¡Tu mejor resultado con ' + r.n + ' cartas (' + NOM_MODO[r.modo] + ')!</div>' : ''}
    <div class="tiles"><div class="tile ${perfecto ? 'bien' : ''}"><b>${r.ok}/${r.total}</b><span>aciertos</span></div>
    ${r.seguidas !== null ? `<div class="tile"><b>${r.seguidas}</b><span>seguidas sin fallo</span></div>` : `<div class="tile"><b>${pc}%</b><span>de acierto</span></div>`}
    <div class="tile"><b>${fmtSeg(r.tMem)}</b><span>mirando</span></div></div>
    <div class="nota" style="text-align:center;margin:6px 0 10px">${r.n} cartas · ${r.seg ? r.seg + ' s por carta' : 'sin límite'} · ${NOM_MODO[r.modo]}${r.ayuda ? ' · con ayuda' : ''} · recordando: ${fmtSeg(r.tRec)}</div>`;
  const falladas = [];
  if (T.modo === 'preguntas') {
    html += `<div class="grupo"><h3>Las preguntas</h3>${T.preguntas.map(p => {
      const real = T.cartas[p.k]; if (!p.ok) falladas.push(real);
      return `<div class="filaRes ${p.ok ? 'ok' : 'ko'}"><span class="pos">${p.k + 1}</span>${htmlCarta(real)}<span class="txt">${p.tipo === 'carta' ? `¿Carta nº ${p.k + 1}?` : `¿Posición del ${nombreCarta(real)}?`}${p.ok ? '' : `<small>Dijiste: ${p.tipo === 'carta' ? (p.dicho ? nombreCarta(p.dicho) : '—') : 'la ' + (p.dicho + 1)}</small>`}</span><span class="marca">${p.ok ? '✅' : '❌'}</span></div>`;
    }).join('')}</div>`;
  } else {
    html += `<div class="grupo"><h3>Salió · Dijiste</h3>${T.cartas.map((id, i) => {
      const d = T.resp[i], ok = d === id; if (!ok) falladas.push(id);
      return `<div class="filaRes ${ok ? 'ok' : 'ko'}" data-id="${id}"><span class="pos">${i + 1}</span>${htmlCarta(id)}${d ? htmlCarta(d) : '<div class="carta nose">?</div>'}<span class="txt">${esc(ficha(id).personaje || nombreCarta(id))}${ok ? '' : `<small>${d ? 'Dijiste ' + nombreCarta(d) : 'No te acordaste'}</small>`}</span><span class="marca">${ok ? '✅' : '❌'}</span></div>`;
    }).join('')}</div>`;
  }
  T.falladas = falladas;
  $('resCuerpo').innerHTML = html;
  $('bResRepasar').classList.toggle('oculto', !falladas.length);
  $('resCuerpo').querySelectorAll('.filaRes[data-id]').forEach(e => e.onclick = () => ir('ficha', e.dataset.id));
};
$('bResOtra').onclick = () => $('bEmpezar').onclick();
$('bResRepasar').onclick = () => ir('repaso', T.falladas);

/* ---------- 📊 Mis resultados ---------- */
PINTAR.historial = () => {
  const h = LS.get('mn-memoria-historial', []);
  if (!h.length) { $('histCuerpo').innerHTML = '<div class="grupo" style="text-align:center">Aún no has hecho ningún test.<br><br>Empieza con pocas cartas (5 o 10) y sin límite de tiempo 😉</div>'; return; }
  const cartas = h.reduce((a, x) => a + (x.modo === 'preguntas' ? 0 : x.n), 0);
  const perf = h.filter(x => x.ok === x.total && x.modo !== 'preguntas');
  const maxPerf = perf.length ? Math.max(...perf.map(x => x.n)) : 0;
  const maxSeg = Math.max(0, ...h.map(x => x.seguidas || 0));
  let html = `<div class="tiles"><div class="tile"><b>${h.length}</b><span>tests</span></div><div class="tile bien"><b>${maxPerf || '—'}</b><span>cartas sin fallo (récord)</span></div><div class="tile"><b>${maxSeg}</b><span>mejor racha seguida</span></div></div>
    <div class="nota" style="text-align:center;margin:6px 0 12px">Has recordado ${cartas} cartas en total</div>`;
  // récord por número de cartas: el mejor acierto y, si es perfecto, el que menos tiempo miró
  const grupos = {};
  for (const x of h) if (x.modo !== 'preguntas') { const g = grupos[x.n] = grupos[x.n] || []; g.push(x); }
  const ns = Object.keys(grupos).map(Number).sort((a, b) => a - b);
  if (ns.length) {
    html += `<div class="grupo"><h3>🏆 Mis récords (ordenar y teclear)</h3><table class="liga"><tr><th>Cartas</th><th>Mejor</th><th>Más rápido sin fallo</th><th>Veces</th></tr>`;
    for (const n of ns) {
      const g = grupos[n], mej = g.reduce((a, x) => x.ok > a.ok ? x : a), p = g.filter(x => x.ok === x.total);
      const rap = p.length ? p.reduce((a, x) => x.tMem < a.tMem ? x : a) : null;
      html += `<tr><td><b>${n}</b></td><td>${mej.ok}/${n}</td><td>${rap ? fmtSeg(rap.tMem) : '—'}</td><td>${g.length}</td></tr>`;
    }
    html += '</table></div>';
  }
  html += `<div class="grupo"><h3>Últimos tests</h3>${h.slice(0, 40).map(x => `<div class="recfila"><span class="pos">${x.ok === x.total ? '🏆' : x.ok / x.total >= .7 ? '👏' : '🧠'}</span><span class="rnom">${x.ok}/${x.total} · ${x.n} cartas<small>${fmtFecha(x.t)} · ${NOM_MODO[x.modo]} · ${x.seg ? x.seg + ' s' : 'sin límite'}${x.ayuda ? ' · ayuda' : ''}</small></span><span class="rval">${fmtSeg(x.tMem)}</span></div>`).join('')}</div>`;
  $('histCuerpo').innerHTML = html;
};
$('bBorrarHist').onclick = () => ventana('<h2>¿Borrar los resultados?</h2><div class="sub">Tus fichas no se tocan.</div>', [{ t: '🗑️ Sí, borrar', f: () => { LS.del('mn-memoria-historial'); PINTAR.historial(); } }, { t: 'No', clase: 'no' }]);
