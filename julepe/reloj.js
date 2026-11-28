// Julepe — ⏱️ partida rápida: reloj para tu turno y rivales «relámpago» (como en Mi Chinchorro).
// Ajustes → «Partida rápida»: No / 8 s por turno / 5 s por turno / ♟️ ajedrez (40 s por mano + 2 s por jugada).
// Si se te acaba el tiempo: al decidir, pasas; en el cambio, se cambian las que tengas marcadas (o ninguna);
// al echar carta, se juega por ti como lo haría la rival Normal.
'use strict';
const RELOJ_BANCO = 40, RELOJ_INC = 2;
const relojModo = () => (typeof ONLINE !== 'undefined' && ONLINE) ? 0 : (JP.reloj || 0);   // en mesas online no hay reloj                 // 0 | 8 | 5 | 'ajedrez'
const relampago = () => !!relojModo();

let relojT = null, relojFin = 0, relojToken = 0, relojTick = 0, relojBanco = RELOJ_BANCO;
function relojCaja() {
  let el = $('relojPartida');
  if (!el) {
    el = document.createElement('div');
    el.id = 'relojPartida';
    el.style.cssText = 'position:fixed;z-index:15;background:#1b1b1b;color:#fff;border-radius:14px;padding:5px 6px 7px;font-weight:800;font-size:20px;' +
      'line-height:1.15;border:2px solid #f3c44f;box-sizing:border-box;text-align:center;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.4);display:none;width:78px';
    el.innerHTML = '<div id="relojIco" style="font-size:.9em">⏱️</div><div id="relojNum" style="font-variant-numeric:tabular-nums">5</div>' +
      '<div style="height:5px;background:rgba(255,255,255,.2);border-radius:3px;margin-top:4px"><div id="relojBarra" style="height:100%;width:100%;background:#4caf50;border-radius:3px"></div></div>';
    document.body.appendChild(el);
  }
  return el;
}
function relojOcultar() { const el = $('relojPartida'); if (el) el.style.display = 'none'; }
const relojFmt = seg => `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, '0')}`;
// Encima del plato, en el hueco libre de la derecha de la mesa
function relojColocar() {
  const caja = $('relojPartida'), pl = $('mPlato'); if (!caja || !pl) return;
  const r = pl.getBoundingClientRect(); if (!r.width) return;
  caja.style.left = Math.min(window.innerWidth - caja.offsetWidth - 6, r.left + r.width / 2 - caja.offsetWidth / 2) + 'px';
  caja.style.top = Math.max(4, r.top - caja.offsetHeight - 10) + 'px';
}
const enLaMesa = () => !$('juego').classList.contains('oculto') && enPartida;
// Modo ajedrez: mientras juegan las demás, tu reloj se ve quieto (y un poco apagado) con lo que te queda
function relojMostrarQuieto() {
  if (relojModo() !== 'ajedrez' || relojT) return;
  if (!enLaMesa()) return relojOcultar();
  const caja = relojCaja();
  caja.style.display = 'block'; caja.style.opacity = '0.6';
  $('relojIco').textContent = '♟️'; $('relojNum').textContent = relojFmt(relojBanco);
  const b = $('relojBarra'); b.style.width = Math.min(100, 100 * relojBanco / RELOJ_BANCO) + '%'; b.style.background = '#9e9e9e';
  relojColocar();
}
setInterval(() => { if (!relojT) { if (relojModo() === 'ajedrez' && enLaMesa()) relojMostrarQuieto(); else relojOcultar(); } }, 400);

function relojNuevaMano() { relojBanco = RELOJ_BANCO; }
// Empieza tu turno (lo llama paso)
function relojEmpezar() {
  relojParar(false);
  const m = relojModo(); if (!m) return relojOcultar();
  let seg;
  if (m === 'ajedrez') { relojBanco += RELOJ_INC; seg = relojBanco; } else seg = +m;
  const token = ++relojToken, fase = J.fase;
  relojFin = performance.now() + seg * 1000; relojTick = 0;
  const total = m === 'ajedrez' ? Math.max(seg, 20) : seg;
  const caja = relojCaja(); caja.style.display = 'block'; caja.style.opacity = '1';
  const pintarR = () => {
    const quedan = Math.max(0, (relojFin - performance.now()) / 1000);
    $('relojIco').textContent = m === 'ajedrez' ? '♟️' : '⏱️';
    $('relojNum').textContent = m === 'ajedrez' ? relojFmt(quedan) : `${Math.ceil(quedan)} s`;
    relojColocar();
    const b = $('relojBarra');
    b.style.width = Math.min(100, 100 * quedan / total) + '%';
    b.style.background = quedan <= 2 ? '#e53935' : quedan <= 4 ? '#ffb300' : '#4caf50';
    const s = Math.ceil(quedan);
    if (quedan <= 3 && quedan > 0 && s !== relojTick) { relojTick = s; vibrar('turno'); }
    return quedan;
  };
  pintarR();
  relojT = setInterval(() => {
    if (token !== relojToken || !enPartida || J.turno !== 0 || J.fase !== fase) { relojParar(false); return; }
    if (pintarR() <= 0) { relojParar(false); relojAgotado(token); }
  }, 100);
}
// Termina tu turno: en modo ajedrez se guarda lo que te quedaba
function relojParar(guardar = true) {
  if (relojT) { clearInterval(relojT); relojT = null; }
  if (guardar && relojModo() === 'ajedrez' && relojFin) relojBanco = Math.max(0, (relojFin - performance.now()) / 1000);
  relojFin = 0;
  if (relojModo() === 'ajedrez') relojMostrarQuieto(); else relojOcultar();
}
// Se acabó el tiempo: se juega por ti lo más prudente
async function relojAgotado(token) {
  if (relojModo() === 'ajedrez') relojBanco = 0;
  aviso('⏱️ ¡Se acabó tu tiempo!');
  for (let k = 0; k < 30 && ocupado; k++) await espera(100);     // si hay una carta volando, se espera
  if (!enPartida || J.turno !== 0 || ocupado) return;
  const e = Object.assign({}, LS.get(CLAVE_ESTAD, {})); e.relojAgotados = (e.relojAgotados || 0) + 1; LS.set(CLAVE_ESTAD, e);
  if (J.fase === 'decidir') $('botones').querySelector('[data-a="paso"]')?.click();
  else if (J.fase === 'cambio') $('botones').querySelector('[data-a="cambiar"]')?.click();
  else if (J.fase === 'jugar') {
    const c = botJuega(0), el = $('mano').querySelector(`.carta[data-id="${c.id}"]`);
    if (el) el.click();
  }
}
