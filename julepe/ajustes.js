// Julepe · pantalla de ajustes (como la de Mi Chinchorro). Lo marcado con j: es propio del julepe (mn-julepe-pref);
// lo demás se comparte con Mi Chinchorro (mc-ajustes2).
'use strict';
const OPC = [
  { h: 'La partida' },
  { k: 'jugadores', j: 1, t: 'Número de jugadores', op: [[3, '3'], [4, '4'], [5, '5'], [6, '6']] },
  { k: 'perfil', t: 'Quién eres', perfil: true },
  { k: 'mesa', t: 'Con quién juegas', mesa: true },
  { k: 'nivel', j: 1, t: 'Dificultad de todos los rivales', op: [[0, 'Fácil'], [1, 'Normal'], [2, 'Difícil'], [3, 'Experta 🧠']] },
  { k: 'reloj', j: 1, t: 'Partida rápida ⏱️ (reloj para tu turno y rivales relámpago)', op: [[0, 'No'], [8, '8 s por turno'], [5, '5 s por turno'], ['ajedrez', '♟️ Ajedrez: 40 s por mano + 2 s por jugada']] },
  { k: 'velocidad', t: 'Velocidad de los rivales', op: [[0, 'Despacio'], [1, 'Normal'], [2, 'Rápido']] },
  { k: 'charla', t: 'Comentarios de los personajes 💬', op: [[0, 'No'], [1, 'Pocos'], [2, 'Muchos']] },
  { k: 'fichas', j: 1, t: 'Fichas al empezar una partida nueva', op: [[10, '10'], [20, '20'], [50, '50'], [100, '100']] },
  { h: 'Cómo se ve y se oye' },
  { k: 'naipes', t: 'Naipes', vis: true },
  { k: 'indices', t: 'Números grandes en los naipes (Clásicos y Castellana)', op: [[true, 'Sí'], [false, 'No']] },
  { k: 'vibrar', t: 'Vibración (cuando te toca)', op: [[true, 'Sí'], [false, 'No']] },
  { k: 'sonido', t: 'Sonido 🔊', op: [[0, 'No'], [1, 'Efectos'], [2, 'Efectos y voces']] },
  { k: 'sonidoTipo', t: 'Tipo de sonido de las cartas (prueba)', op: [['real', '🃏 Real (grabado)'], ['clasico', '🎛️ Clásico (el de siempre)']] },
  { k: 'tapete', t: 'Tapete', op: [['verde', '🟩 Verde'], ['azul', '🟦 Azul'], ['granate', '🟥 Granate'], ['madera', '🟫 Madera'], ['noche', '⬛ Noche']] },
  { k: 'dibujo', t: 'Dibujo del tapete (oros, copas, espadas y bastos)', op: [['A', 'A · Liso'], ['B', 'B · Muy suave'], ['C', 'C · Suave'], ['D', 'D · Marcado']] },
  { k: 'reverso', t: 'Reverso de las cartas', op: [['rojo', '🟥 Rojo'], ['azul', '🟦 Azul'], ['verde', '🟩 Verde'], ['morado', '🟪 Morado'], ['negro', '⬛ Negro']] }
];
const NIV_EMO = ['🟢', '🟡', '🔴', '🧠'];

// los rivales sentados (personajes de Mi Chinchorro), sin ti, completando si faltan
function rivalesJulepe() {
  const yo = (PREF.nombre || '').trim().toLowerCase(), falta = JP.jugadores - 1;
  const noSoy = n => PERSONAJES[n] && n.toLowerCase() !== yo && n !== PREF.avatar;   // ni tu nombre ni tu avatar
  let r = (JP.rivales || PREF.rivales || []).filter(noSoy);
  for (const n of ['Matilde', 'Elvira', 'Pepita', 'MCarmen', 'Lucas', 'Manolo', 'Andrés', 'Pedro']) { if (r.length >= falta) break; if (!r.includes(n) && noSoy(n)) r.push(n); }
  return r.slice(0, falta);
}
const nivelRival = n => (JP.nivelDe || {})[n] ?? JP.nivel;

function pintarAjustes() {
  $('notaPartida').classList.toggle('oculto', !LS.get('mn-julepe-partida', null));
  let h = '', abierto = false;
  const val = o => o.j ? JP[o.k] : PREF[o.k];
  for (const o of OPC) {
    if (o.h) { if (abierto) h += '</div>'; h += `<div class="grupo"><h3>${o.h}</h3>`; abierto = true; continue; }
    h += `<div class="opc"><div class="tit">${o.t}</div>`;
    if (o.perfil) {
      h += `<input data-k="nombre" value="${esc(PREF.nombre || '')}" placeholder="Escribe tu nombre">`;
      h += `<div class="tit" style="margin-top:10px">Tu avatar</div><div class="avatares">${opcionesAvatar().map(k => `<button class="avbtn" data-avatar="${k}" aria-pressed="${PREF.avatar === k}">${avatarSVG(k)}</button>`).join('')}</div>`;
      h += `<div class="nota">Es el mismo que en Mi Chinchorro.</div></div>`;
      continue;
    }
    if (o.mesa) {
      const yo = (PREF.nombre || '').trim().toLowerCase(), sent = rivalesJulepe(), falta = JP.jugadores - 1;
      h += `<div class="nota" style="margin:-2px 0 8px">Toca para sentar o levantar. Sentados: <b>${sent.length} de ${falta}</b>.</div><div class="porrival">`;
      for (const n of NOMBRES_P) {
        if (n.toLowerCase() === yo || n === PREF.avatar) continue;
        const dentro = sent.includes(n), nv = nivelRival(n);
        h += `<div class="fr ${dentro ? '' : 'fuera'}"><button class="sentar" data-sentar="${n}" aria-pressed="${dentro}">${avatarSVGmini(n)}${n}${dentro ? ' ✓' : ''}</button>`
          + (dentro ? `<div class="seg chico">${NIV_EMO.map((e, v) => `<button data-nivelde="${n}" data-v="${v}" aria-pressed="${nv === v}">${e}</button>`).join('')}</div>` : '') + '</div>';
      }
      h += `<div class="nota">🟢 Fácil · 🟡 Normal · 🔴 Difícil · 🧠 Experta</div></div></div>`;
      continue;
    }
    if (o.vis) {
      const muestra = [{ s: 0, r: 1 }, { s: 1, r: 12 }, { s: 2, r: 7 }];
      const opcion = (v, l) => { const g = PREF.naipes; PREF.naipes = v; const cs = muestra.map((c, k) => htmlCarta(Object.assign({ id: 'm' + k }, c))).join(''); PREF.naipes = g;
        return `<button data-k="naipes" data-v='"${v}"' aria-pressed="${PREF.naipes === v}" class="naipe"><span class="trio">${cs}</span>${l}</button>`; };
      h += `<div class="seg">${opcion('grabado', 'Clásica')}${opcion('castellana', 'Castellana')}${opcion('dibujadas', 'Sencillos')}</div></div>`;
      continue;
    }
    h += `<div class="seg">${o.op.map(([v, l]) => `<button data-k="${o.k}" data-j="${o.j ? 1 : ''}" data-v='${JSON.stringify(v)}' aria-pressed="${val(o) === v}">${l}</button>`).join('')}</div></div>`;
  }
  $('opciones').innerHTML = h + '</div>';
  $('opciones').querySelectorAll('button').forEach(b => b.onclick = () => {
    if (b.dataset.avatar) { PREF.avatar = b.dataset.avatar; PREF.perfilHecho = true; }
    else if (b.dataset.sentar) {
      const n = b.dataset.sentar, falta = JP.jugadores - 1;
      let r = rivalesJulepe();
      if (r.includes(n)) { if (r.length <= 2) return aviso('Hacen falta al menos 2 rivales'); r = r.filter(x => x !== n); JP.jugadores = r.length + 1; }
      else if (r.length >= falta) { if (falta >= 5) return aviso('Ya hay 5 rivales: levanta antes a alguien'); r.push(n); JP.jugadores = r.length + 1; }
      else r.push(n);
      JP.rivales = r;
    }
    else if (b.dataset.nivelde) JP.nivelDe = Object.assign({}, JP.nivelDe, { [b.dataset.nivelde]: +b.dataset.v });
    else if (b.dataset.j) { JP[b.dataset.k] = JSON.parse(b.dataset.v); if (b.dataset.k === 'nivel') JP.nivelDe = {}; if (b.dataset.k === 'jugadores') JP.rivales = rivalesJulepe(); }
    else PREF[b.dataset.k] = JSON.parse(b.dataset.v);
    guardarPref(); guardarJP(); aplicarTema(); pintarAjustes();
    if ((b.dataset.k === 'sonido' || b.dataset.k === 'sonidoTipo') && PREF.sonido > 0) { sonar('carta'); if (PREF.sonido === 2) setTimeout(() => hablar('Matilde', '¿Entras o pasas?'), 300); }
  });
  $('opciones').querySelectorAll('input[data-k="nombre"]').forEach(i => i.oninput = () => {
    PREF.nombre = i.value.trim(); PREF.perfilHecho = !!PREF.nombre;
    if (/^letra:/.test(PREF.avatar || '') && PREF.nombre) PREF.avatar = PREF.avatar.replace(/^letra:[^:]*:/, `letra:${PREF.nombre[0].toUpperCase()}:`);
    guardarPref();
  });
}
$('bReset').onclick = () => {
  for (const k of ['sonido', 'sonidoTipo', 'vibrar', 'tapete', 'dibujo', 'reverso', 'naipes', 'indices', 'velocidad', 'charla']) PREF[k] = DEF[k];
  JP = Object.assign({}, DEF_J); guardarPref(); guardarJP(); aplicarTema(); pintarAjustes(); aviso('Ajustes de siempre puestos');
};
$('bAjustes').onclick = () => ir('ajustes');
$('bReglas').onclick = () => ir('reglas');
