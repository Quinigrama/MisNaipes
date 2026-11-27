// Carga el motor y los rivales del julepe en Node (simulaciones y pruebas), igual que la web:
//   const JL = require('./herramientas/julepe-node.js');
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const src = ['julepe/reglas.js', 'julepe/bots.js'].map(f => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/if \(typeof module[\s\S]*$/, '')).join('\n');
const m = { exports: {} };
new Function('module', 'require', src + `
module.exports = { get J() { return J; }, PALOS_J, fuerzaJ, nombreCartaJ, semillaJ, nuevaPartidaJ, repartirJ, decidirJ, cambiarJ, legalesJ,
  jugarCartaJ, entrantes, gananteBaza, ganaA, botDecide, botCambia, botJuega, bazasEsperadas };`)(m, require);
module.exports = m.exports;
