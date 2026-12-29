import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(0, 15, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'F-110', Water, ...buildShip(), floorY: -10, shade: 5, reach: 82, hour: 9.5, modes: ['mar', 'estudio'], start: 'tres', wake: [62.3, 8.6, 70, 42, 0],
  views: {
    tres: ['Tres cuartos', [.80, .2, -.66], 160, V(4, 14, 0)], estribor: ['Estribor', [0, .05, 1], 170, mid], babor: ['Babor', [0, .05, -1], 170, mid], proa: ['Proa', [1, .1, 0], 126, V(0, 19, 0)], popa: ['Popa', [-1, .22, 0], 116, V(-30, 17, 0)],
    planta: ['Planta', [0, 1, .0012], 166, V(0, 0, 0)], alta: ['Desde arriba', [.45, .5, .74], 168, V(0, 8, 0)], quilla: ['Quilla', [.6, -.42, .75], 166, V(0, 2, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    canon: ['Cañón de 127 mm', [.62, .3, -.8], 18, P(17, 8), null, 4], vls: ['Celdas', [.5, .75, -.6], 24, P(29.1, 7), null, 2], puente: ['Puente', [.8, .28, -.56], 32, P(41, 12.5), null, 6], radar: ['Radar', [.68, .12, -.74], 32, P(51, 17.5), null, 2],
    mastil: ['Mástil', [.6, .1, -.8], 44, P(52, 35), null, 14], chimenea: ['Chimenea', [-.4, .5, -.8], 34, P(75, 15), null, 4], misiles: ['Misiles', [.1, .5, -.86], 22, P(63, 12), null, 3], director: ['Iluminador', [-.6, .3, .75], 24, P(94, 17), null, 5],
    hangar: ['Hangar', [-.95, .22, -.3], 32, P(115, 8), null, 6], heli: ['Helipuerto', [-.6, .6, .55], 42, P(130, 5.5), null, 5], ancla: ['Anclas', [.72, .02, .7], 24, P(6, 6, 2), null, 5], sonar: ['Bulbo de sonar', [.7, -.12, .7], 34, P(15, -3.5), bajo, 3], helices: ['Hélices', [-.75, -.1, .7], 30, P(133, -3), bajo, 2]
  }
});
