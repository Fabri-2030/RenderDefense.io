import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(0, 13, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'FREMM EVO', Water, ...buildShip(), floorY: -9, shade: 5, reach: 76, hour: 9.5, modes: ['mar', 'estudio'], start: 'tres', wake: [55.5, 7.9, 63.6, 40, 0],
  views: {
    tres: ['Tres cuartos', [.80, .2, -.66], 142, V(2, 11, 0)], estribor: ['Estribor', [0, .05, 1], 156, mid], babor: ['Babor', [0, .05, -1], 156, mid], proa: ['Proa', [1, .1, 0], 102, V(0, 16, 0)], popa: ['Popa', [-1, .24, 0], 98, V(-28, 13, 0)],
    planta: ['Planta', [0, 1, .0012], 154, V(0, 0, 0)], alta: ['Desde arriba', [.5, .5, -.7], 148, V(0, 6, 0)], quilla: ['Quilla', [.6, -.42, .75], 150, V(0, 0, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    canon: ['Cañón de 76 mm', [.62, .32, -.8], 15, P(21, 11.6), null, 3], vls: ['Celdas de proa', [.5, .75, -.6], 20, P(30.3, 10.9), null, 2], puente: ['Puente', [.8, .3, -.6], 28, P(41, 14.6), null, 3], radar: ['Radares planos', [.72, .16, -.7], 26, P(49, 18.6, -3), null, 4], mastil: ['Mástil', [.6, .1, -.8], 38, P(54, 32), null, 13],
    senuelos: ['Señuelos', [.35, .35, -.9], 15, P(54.5, 13.4, -9), null, 2], misiles: ['Misiles', [.25, .7, -.75], 24, P(70, 12.5), null, 4], chimenea: ['Chimenea', [.3, .4, -.85], 34, P(87, 19), null, 6], popaRadar: ['Radares de popa', [-.75, .28, -.62], 26, P(97, 19), null, 6], canon2: ['Cañón de popa', [-.65, .4, -.7], 18, P(106.5, 16.8), null, 3],
    heli: ['Sea Hawk', [.6, .45, -.75], 21, P(129, 8), null, 5], cubierta: ['Helipuerto', [-.75, .55, -.4], 42, P(127, 6), null, 1], ancla: ['Ancla', [.75, .02, -.66], 18, P(4, 7.4), null, 3], sonar: ['Bulbo de sonar', [.7, -.12, -.7], 30, P(16, -4), bajo, 3], helices: ['Hélices', [-.75, -.1, -.7], 28, P(132, -3), bajo, 2]
  }
});
