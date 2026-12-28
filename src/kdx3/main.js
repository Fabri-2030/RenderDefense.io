import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(0, 13, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'KDX-III 995', Water, ...buildShip(), floorY: -11, shade: 5, reach: 88, hour: 9.5, modes: ['mar', 'estudio'], start: 'tres', wake: [64.4, 8.8, 74, 46, 0],
  views: {
    tres: ['Tres cuartos', [.80, .22, -.66], 162, V(2, 11, 0)], estribor: ['Estribor', [0, .05, 1], 180, mid], babor: ['Babor', [0, .05, -1], 180, mid], proa: ['Proa', [1, .1, 0], 118, V(0, 16, 0)], popa: ['Popa', [-1, .24, 0], 110, V(-30, 13, 0)],
    planta: ['Planta', [0, 1, .0012], 178, V(0, 0, 0)], alta: ['Desde arriba', [-.45, .56, .7], 172, V(0, 6, 0)], quilla: ['Quilla', [.6, -.42, .75], 172, V(0, 0, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    canon: ['Cañón de proa', [.62, .3, -.8], 28, P(29, 11.5), null, 4], vls: ['Celdas de proa', [.5, .75, -.6], 28, P(40, 11.5), null, 2], phalanx: ['Phalanx', [.72, .3, -.62], 18, P(48.6, 17.6), null, 4], radar: ['Radar', [.68, .12, -.74], 26, P(55.5, 14.5, -7), null, 3], puente: ['Puente', [.8, .26, -.56], 32, P(58, 19.5), null, 5],
    mastil: ['Mástil', [.6, .1, -.8], 44, P(66, 29.5), null, 12], chimenea: ['Chimeneas', [.35, .6, .75], 52, P(88, 17), null, 4], bote: ['Botes', [-.1, .24, -.96], 24, P(76, 10.5, -8), null, 2], misiles: ['Misiles', [-.35, .5, -.8], 22, P(89.6, 10), null, 4], vlspopa: ['Celdas de popa', [-.5, .75, -.6], 34, P(134.8, 12), null, 2],
    ram: ['Lanzador RAM', [-.72, .2, -.66], 9.5, P(141.4, 13.9, -4.6), null, 3], hangar: ['Hangar', [-.95, .26, .3], 34, P(144, 9), null, 5], heli: ['Helipuerto', [-.6, .7, .5], 40, P(157, 6), null, 2], ancla: ['Anclas', [.72, .02, -.7], 24, P(6, 8.2, -2), null, 4], helices: ['Hélices', [-.75, -.1, .7], 30, P(160, -4), bajo, 2]
  }
});
