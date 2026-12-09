# 🃏 MisNaipes

Juegos de cartas con **baraja española** para jugar en el móvil.

**Menú de juegos:** https://quinigrama.github.io/MisNaipes/

| Juego | Dirección | Estado |
|---|---|---|
| 🃏 **Chinchón** | https://quinigrama.github.io/MiChinchorro/ | app aparte ([repo MiChinchorro](https://github.com/Quinigrama/MiChinchorro)) |
| 🂠 Julepe | `/julepe/` | próximamente |
| 🧠 Sinapsis Violenta | https://quinigrama.github.io/MiMnemonic/ | app aparte |

Nació como copia de [Mi Chinchorro](https://github.com/Quinigrama/MiChinchorro). Desde el 27/11/2026 el chinchón vuelve a vivir solo en Mi Chinchorro, y MisNaipes queda para los demás juegos (julepe, póker…). `chinchon/` es solo una redirección a Mi Chinchorro (conserva `?mesa=` de las invitaciones) y un service worker que se da de baja y borra sus copias.

## Cómo está organizado
```
index.html, manifest.webmanifest, sw.js, iconos   → el menú (instalable como «MisNaipes»)
comun/                  → lo que sirve para cualquier juego (interfaz, avatares, sonido, estadísticas, Firebase…)
naipes/, naipes-castellana/  → las barajas, compartidas por todos los juegos
chinchon/               → redirección a Mi Chinchorro (para enlaces antiguos)
herramientas/           → generadores de barajas e iconos
```
- **Cada juego se instala por separado** (su manifest y su service worker tienen el alcance de su carpeta), así quien solo juega al chinchón solo ve el chinchón.
- Los juegos cargan lo común con `../comun/…` y las barajas con `../naipes/…` (constante `RAIZ` en `comun/interfaz.js`).
- **Cachés:** son comunes a todo `quinigrama.github.io`, así que cada service worker solo crea y borra las suyas (`misnaipes-menu-…`, y las de cada juego). Nunca borrar cachés ajenas.
- **Datos:** mismo dominio que Mi Chinchorro, así que comparten `localStorage` (claves `mc-…`), sesión de Google y Firebase (proyecto `michinchorro`).

## Herramientas
- La huella y el motor del chinchón en Node están en el repo MiChinchorro (`herramientas/huella.js`, `herramientas/motor-node.js`).
- `node herramientas/generar-castellana.js`: regenera la baraja Castellana.
- `herramientas/icono-menu.svg`: dibujo del icono del menú.

## Instalar en el móvil
- **Android (Chrome):** abre el enlace → botón 📲 o menú ⋮ → *Instalar aplicación*
- **iPhone (Safari):** abre el enlace → Compartir → *Añadir a pantalla de inicio*

El dinero es de mentira 😉

## Derechos de autor

© 2026 Roberto · Quinigrama. **Todos los derechos reservados.** El código, las barajas y las imágenes no se pueden copiar, modificar ni reutilizar sin permiso. Ver [AVISO-LEGAL.md](AVISO-LEGAL.md).
