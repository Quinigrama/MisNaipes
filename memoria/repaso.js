// Memoria de Naipes · 🎓 Repasar las fichas: carta → personaje, personaje → carta o mezcla.
// Las que fallas salen más a menudo (cuentas en mn-memoria-repaso: { id: { ok, mal, t } }).
'use strict';
let RP = null;
let repasoPalo = -1, repasoCuantas = 10;
PINTAR.repaso = lista => {
  RP = null;
  const hechas = conPersonaje();
  if (!hechas.length) {
    $('repCuerpo').innerHTML = `<div class="grupo" style="text-align:center">Para repasar, primero dale personaje a alguna carta en <b>📇 Mi baraja</b>.<br><br>Ejemplo: 2 de copas → <b>Rafa Nadal</b> (copas = deportistas, 2 = N de Nadal).</div><button class="grande" data-ir="baraja" style="margin:auto">📇 Ir a Mi baraja</button>`;
    return;
  }
  if (Array.isArray(lista)) {
    const ids = lista.filter(id => hechas.includes(id));
    if (ids.length) return empezarRepaso(ids, true);
    aviso('Esas cartas aún no tienen personaje: rellena sus fichas 📇');
  }
  const pal = s => hechas.filter(id => s < 0 || carta(id).s === s).length;
  $('repCuerpo').innerHTML = `<div class="grupo">
    <div class="opc"><div class="tit">¿Qué te enseño?</div><div class="seg">${[['carta', '🃏 La carta → ¿quién es?'], ['personaje', '👤 El personaje → ¿qué carta?'], ['mezcla', '🔀 Mezclado']].map(([v, l]) => `<button data-rs="${v}" aria-pressed="${PM.sentido === v}">${l}</button>`).join('')}</div></div>
    <div class="opc"><div class="tit">¿Qué cartas?</div><div class="seg">${[[-1, 'Todas']].concat(PALOS_M.map((p, s) => [s, EMO_PALO[s] + ' ' + p])).map(([s, l]) => `<button data-rp="${s}" aria-pressed="${repasoPalo === s}" ${pal(s) ? '' : 'disabled'}>${l}<small style="display:block;font-size:13px">${pal(s)}</small></button>`).join('')}</div></div>
    <div class="opc"><div class="tit">¿Cuántas?</div><div class="seg">${[[10, '10'], [20, '20'], [0, 'Todas']].map(([v, l]) => `<button data-rc="${v}" aria-pressed="${repasoCuantas === v}">${l}</button>`).join('')}</div></div>
    <div class="nota">Las que más fallas salen antes y más a menudo.</div></div>
    <button class="grande" id="bRepEmpezar" style="margin:auto">🎓 Empezar</button>`;
  $('repCuerpo').querySelectorAll('[data-rs]').forEach(e => e.onclick = () => { PM.sentido = e.dataset.rs; guardarPM(); PINTAR.repaso(); });
  $('repCuerpo').querySelectorAll('[data-rp]').forEach(e => e.onclick = () => { repasoPalo = +e.dataset.rp; PINTAR.repaso(); });
  $('repCuerpo').querySelectorAll('[data-rc]').forEach(e => e.onclick = () => { repasoCuantas = +e.dataset.rc; PINTAR.repaso(); });
  $('bRepEmpezar').onclick = () => {
    const ids = hechas.filter(id => repasoPalo < 0 || carta(id).s === repasoPalo);
    empezarRepaso(elegirPorPeso(ids, repasoCuantas || ids.length));
  };
};
function elegirPorPeso(ids, n) {
  const S = LS.get('mn-memoria-repaso', {}), quedan = ids.slice(), out = [];
  const peso = id => { const x = S[id]; return x ? (1 + 2 * x.mal) / (1 + x.ok) : 1.5; };
  while (out.length < n && quedan.length) {
    const tot = quedan.reduce((a, id) => a + peso(id), 0); let r = Math.random() * tot, k = 0;
    while (k < quedan.length - 1 && (r -= peso(quedan[k])) > 0) k++;
    out.push(quedan.splice(k, 1)[0]);
  }
  return out;
}
function empezarRepaso(ids, falladas) {
  RP = { cola: falladas ? azar(ids) : ids, k: 0, ok: 0, mal: 0, total: ids.length, vueltas: new Set() };
  pintarTarjeta();
}
function pintarTarjeta() {
  if (RP.k >= RP.cola.length) return finRepaso();
  const id = RP.cola[RP.k], f = ficha(id);
  RP.sent = PM.sentido === 'mezcla' ? (Math.random() < 0.5 ? 'carta' : 'personaje') : PM.sentido;
  const frente = RP.sent === 'carta'
    ? `<div class="tarjCarta">${htmlCarta(id, 'grandota')}</div><div class="pregunta">¿Quién es?</div>`
    : `<div class="tarjPers">${FOTO_URL[id] ? `<img src="${FOTO_URL[id]}" alt="">` : '<span class="sinfoto">👤</span>'}<b>${esc(f.personaje)}</b></div><div class="pregunta">¿Qué carta es?</div>`;
  $('repCuerpo').innerHTML = `<div class="recInfo">${RP.k + 1} de ${RP.cola.length} <small>· ✅ ${RP.ok} · ❌ ${RP.mal}</small></div>
    <div class="tarjeta" id="tarjeta">${frente}</div>
    <button class="grande" id="bVer" style="margin:12px auto 0">👁️ Ver la respuesta</button>`;
  $('bVer').onclick = () => revelar(id);
  $('tarjeta').onclick = () => revelar(id);
}
function revelar(id) {
  if ($('bVer') === null) return;
  const f = ficha(id), p = pista(id);
  sonar('carta');
  $('tarjeta').onclick = null;
  $('tarjeta').innerHTML = `<div class="revela">${htmlCarta(id, 'volteada')}<div class="revTxt">
      ${FOTO_URL[id] ? `<img class="fotoRev" src="${FOTO_URL[id]}" alt="">` : ''}
      <b>${esc(f.personaje)}</b><small>${esc(nombreCarta(id))}</small>
      <small class="pistaM">${esc(p.tema || PALOS_M[carta(id).s])} · ${p.num} → ${esc(p.letras)}</small></div></div>
    ${f.relato ? `<div class="relato">📖 ${esc(f.relato)}</div>` : ''}`;
  $('bVer').outerHTML = `<div class="jbot"><button id="bNo">❌ No me acordaba</button><button class="si" id="bSi">✅ Lo sabía</button></div><button class="secund" id="bEditar" style="margin:10px auto 0">✏️ Cambiar la ficha</button>`;
  const anotar = bien => {
    const S = LS.get('mn-memoria-repaso', {}), x = S[id] = S[id] || { ok: 0, mal: 0 };
    if (bien) { x.ok++; RP.ok++; } else { x.mal++; RP.mal++; if (!RP.vueltas.has(id)) { RP.vueltas.add(id); RP.cola.splice(Math.min(RP.cola.length, RP.k + 4), 0, id); } }
    x.t = Date.now(); LS.set('mn-memoria-repaso', S);
    if (!bien) vibrar('turno');
    RP.k++; pintarTarjeta();
  };
  $('bSi').onclick = () => anotar(true);
  $('bNo').onclick = () => anotar(false);
  $('bEditar').onclick = () => ir('ficha', id);
}
function finRepaso() {
  const pc = Math.round(100 * RP.ok / Math.max(1, RP.ok + RP.mal));
  sonar(pc === 100 ? 'chinchon' : 'golpe');
  $('repCuerpo').innerHTML = `<div class="premio">${pc === 100 ? '🏆' : pc >= 70 ? '👏' : '💪'}</div>
    <h2 style="text-align:center;margin:0 0 10px">Repaso terminado</h2>
    <div class="tiles"><div class="tile bien"><b>${RP.ok}</b><span>sabidas</span></div><div class="tile mal"><b>${RP.mal}</b><span>falladas</span></div><div class="tile"><b>${pc}%</b><span>acierto</span></div></div>
    <div class="nota" style="text-align:center;margin:8px 0 14px">Las que fallaste te volverán a salir antes la próxima vez.</div>
    <button class="grande" id="bRepOtra" style="margin:auto">🎓 Otro repaso</button>`;
  $('bRepOtra').onclick = () => PINTAR.repaso();
}
