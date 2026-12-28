import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(0, 15, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'Hobart 39', Water, ...buildShip(), floorY: -10, shade: 5, reach: 84, hour: 9.5, modes: ['mar', 'estudio'], start: 'tres', wake: [64.1, 8.5, 70.6, 42, 0],
  views: {
    tres: ['Tres cuartos', [.80, .2, -.66], 162, V(4, 14, 0)], estribor: ['Estribor', [0, .05, 1], 172, mid], babor: ['Babor', [0, .05, -1], 172, mid], proa: ['Proa', [1, .1, 0], 128, V(0, 19, 0)], popa: ['Popa', [-1, .22, 0], 122, V(-30, 17, 0)],
    planta: ['Planta', [0, 1, .0012], 170, V(0, 0, 0)], alta: ['Desde arriba', [-.45, .56, .7], 172, V(0, 8, 0)], quilla: ['Quilla', [.6, -.42, .75], 168, V(0, 2, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    canon: ['Cañón de proa', [.62, .3, -.8], 25, P(24.5, 8), null, 4], vls: ['Celdas', [.5, .75, -.6], 26, P(36, 6.5), null, 2], puente: ['Puente', [.8, .24, -.56], 32, P(50, 12.5), null, 5], radar: ['Radar', [.68, .12, -.74], 32, P(60, 17.5), null, 3],
    mastil: ['Mástil', [.6, .1, -.8], 48, P(63.5, 34.5), null, 13], chimenea: ['Chimeneas', [-.3, .5, -.85], 54, P(83, 14), null, 5], misiles: ['Misiles', [.1, .5, -.86], 22, P(79, 9), null, 4], bote: ['Botes', [-.1, .3, .95], 24, P(88.5, 8.5, 7), null, 2],
    director: ['Iluminador', [-.6, .3, .75], 20, P(104.6, 14.5), null, 4], phalanx: ['Phalanx', [-.72, .3, .62], 18, P(113.5, 12, -.6), null, 4], hangar: ['Hangar', [-.95, .26, -.3], 32, P(116, 7), null, 5], heli: ['Helipuerto', [-.6, .7, .5], 42, P(130.5, 4), null, 2],
    ancla: ['Anclas', [.72, .02, .7], 22, P(5.4, 6, 2), null, 4], sonar: ['Bulbo de sonar', [.7, -.12, .7], 34, P(15, -3.5), bajo, 3], helices: ['Hélices', [-.75, -.1, .7], 30, P(134, -3), bajo, 2]
  }
});
