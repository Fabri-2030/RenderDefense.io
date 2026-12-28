import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(0, 13, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'Daegu 821', Water, ...buildShip(), floorY: -11, shade: 5, reach: 88, hour: 9.5, modes: ['mar', 'estudio'], start: 'tres',
  views: {
    tres: ['Tres cuartos', [.80, .2, -.66], 158, V(2, 11, 0)], estribor: ['Estribor', [0, .05, 1], 178, mid], babor: ['Babor', [0, .05, -1], 178, mid], proa: ['Proa', [1, .1, 0], 118, V(0, 16, 0)], popa: ['Popa', [-1, .24, 0], 110, V(-30, 13, 0)],
    planta: ['Planta', [0, 1, .0012], 178, V(0, 0, 0)], alta: ['Desde arriba', [-.45, .56, .7], 172, V(0, 6, 0)], quilla: ['Quilla', [-.55, -.42, .8], 172, V(0, 0, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    canon: ['Cañón de proa', [.62, .3, -.8], 26, P(21, 6.4), null, 4], vls: ['Lanzador vertical', [.5, .75, -.6], 26, P(31, 6), null, 2], puente: ['Puente de mando', [.8, .2, -.6], 38, P(44, 13), null, 6], mastil: ['Mástil y radar', [.6, .1, -.8], 46, P(56, 21.5), null, 13],
    chimenea: ['Chimenea', [-.55, .6, .75], 36, P(69, 12), null, 4], bote: ['Botes', [-.2, .28, .95], 26, P(76.5, 8, 4.5), null, 3], phalanx: ['Phalanx', [-.75, .3, .6], 18, P(98, 11), null, 5], hangar: ['Hangar', [-.95, .22, .3], 34, P(101, 6.5), null, 5], heli: ['Cubierta de vuelo', [-.6, .7, .5], 40, P(112, 3.5), null, 2],
    ancla: ['Ancla', [.5, .02, -.88], 20, P(8, 2.6, -3.4), null, 2], helices: ['Hélices y timones', [-.75, -.1, .7], 30, P(116, -3), bajo, 2]
  }
});
