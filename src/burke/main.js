import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(0, 13, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'Arleigh Burke 51', Water, ...buildShip(), floorY: -10.6, shade: 5, reach: 80, hour: 9.5, modes: ['mar', 'estudio'], start: 'tres', wake: [58.8, 8, 67.5, 42, 0],
  views: {
    tres: ['Tres cuartos', [.80, .22, -.66], 150, V(2, 11, 0)], estribor: ['Estribor', [0, .05, 1], 166, mid], babor: ['Babor', [0, .05, -1], 166, mid], proa: ['Proa', [1, .1, 0], 108, V(0, 16, 0)], popa: ['Popa', [-1, .24, 0], 102, V(-28, 13, 0)],
    planta: ['Planta', [0, 1, .0012], 164, V(0, 0, 0)], alta: ['Desde arriba', [-.45, .56, -.7], 158, V(0, 6, 0)], quilla: ['Quilla', [.6, -.42, .75], 160, V(0, 0, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    canon: ['Cañón Mk 45', [.62, .3, -.8], 17, P(28, 11), null, 4], vls: ['Celdas de proa', [.5, .75, -.6], 24, P(39, 8.5), null, 2], phalanx: ['Phalanx', [.72, .3, -.62], 13, P(46, 16.6), null, 4], radar: ['Radar', [.62, .14, -.78], 26, P(51, 14.8, -6), null, 3], puente: ['Puente', [.8, .26, -.56], 32, P(53, 19), null, 5],
    mastil: ['Mástil', [.6, .1, -.8], 44, P(60, 31), null, 13], chimenea: ['Chimeneas', [-.35, .5, -.8], 50, P(80, 15), null, 6], bote: ['Botes', [-.1, .34, .94], 24, P(90, 8, 8), null, 2], iluminador: ['Iluminadores', [-.7, .3, -.65], 24, P(96, 17), null, 4], misiles: ['Misiles', [-.35, .5, -.8], 22, P(108, 9.6), null, 4], vlspopa: ['Celdas de popa', [-.5, .75, -.6], 28, P(114.5, 8.5), null, 2],
    heli: ['Sea Hawk', [.72, .42, -.66], 21, P(140, 7.2), null, 5], cubierta: ['Helipuerto', [-.75, .55, .4], 44, P(138, 6), null, 1], ancla: ['Anclas', [.72, .02, -.7], 22, P(5, 9.6, -2), null, 4], sonar: ['Bulbo de sonar', [.7, -.12, -.7], 34, P(18, -5), bajo, 3], helices: ['Hélices', [-.75, -.1, .7], 30, P(143, -4), bajo, 2]
  }
});
