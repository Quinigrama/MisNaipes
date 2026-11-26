# 🃏 MisNaipes

Juegos de cartas con **baraja española** para jugar en el móvil.

**Menú de juegos:** https://quinigrama.github.io/MisNaipes/

| Juego | Dirección | Estado |
|---|---|---|
| 🃏 **Chinchón** (Mi Chinchorro) | https://quinigrama.github.io/MisNaipes/chinchon/ | ✅ |
| 🂠 Julepe | `/julepe/` | próximamente |
| 🧠 Sinapsis Violenta | https://quinigrama.github.io/MiMnemonic/ | app aparte |

Es la evolución de [Mi Chinchorro](https://github.com/Quinigrama/MiChinchorro).

## Cómo está organizado
```
index.html, manifest.webmanifest, sw.js, iconos   → el menú (instalable como «MisNaipes»)
comun/                  → lo que sirve para cualquier juego (interfaz, avatares, sonido, estadísticas, Firebase…)
naipes/, naipes-castellana/  → las barajas, compartidas por todos los juegos
chinchon/               → el chinchón, con su propio index, manifest y service worker
herramientas/           → simulaciones en Node, huella del motor, generadores de barajas e iconos
```
- **Cada juego se instala por separado** (su manifest y su service worker tienen el alcance de su carpeta), así quien solo juega al chinchón solo ve el chinchón.
- Los juegos cargan lo común con `../comun/…` y las barajas con `../naipes/…` (constante `RAIZ` en `comun/interfaz.js`).
- **Cachés:** son comunes a todo `quinigrama.github.io`, así que cada service worker solo crea y borra las suyas (`misnaipes-menu-…`, `misnaipes-chinchon-…`). Nunca borrar cachés ajenas.
- **Datos:** mismo dominio que Mi Chinchorro, así que comparten `localStorage` (claves `mc-…`), sesión de Google y Firebase (proyecto `michinchorro`).

## Herramientas
- `node herramientas/huella.js [partidas] [partidasExperta]`: juega partidas entre bots con semillas fijas y da un resumen de todas las jugadas. Si cambia, el motor juega distinto.
- `const E = require('./herramientas/motor-node.js')`: el motor del chinchón en Node.
- `node herramientas/generar-castellana.js`: regenera la baraja Castellana.
- `herramientas/icono-menu.svg`: dibujo del icono del menú.

## Instalar en el móvil
- **Android (Chrome):** abre el enlace → botón 📲 o menú ⋮ → *Instalar aplicación*
- **iPhone (Safari):** abre el enlace → Compartir → *Añadir a pantalla de inicio*

El dinero es de mentira 😉
