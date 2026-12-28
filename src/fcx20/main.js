import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildShip, P } from './ship.js';
const V = (...a) => new Vector3(...a), mid = V(2, 9, 0), bajo = ['estudio'];
window.__v = createViewer({
  title: 'FCX20', Water, ...buildShip(), floorY: -11, shade: 5, modes: ['mar', 'estudio'], start: 'tres',
  views: {
    tres: ['Tres cuartos', [.80, .17, .66], 150, V(4, 10, 0)], estribor: ['Estribor', [0, .05, 1], 178, mid], babor: ['Babor', [0, .05, -1], 178, mid], proa: ['Proa', [1, .1, 0], 112, V(0, 14, 0)], popa: ['Popa', [-1, .2, 0], 104, V(-30, 12, 0)],
    planta: ['Planta', [0, 1, .0012], 178, V(0, 0, 0)], plano: ['Como el plano', [-.52, .52, .72], 172, V(0, 5, 0)], quilla: ['Quilla', [-.55, -.42, .8], 172, V(0, 0, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    heli: ['Helicóptero', [-.35, .42, .85], 34, P(178, 415), null, 6], hangar: ['Hangar', [-.9, .3, .45], 40, P(445, 395), null, 4], ram: ['Lanzador RAM', [.7, .2, .68], 13, P(486, 303), null, 4], chimenea: ['Chimenea', [-.55, .55, .75], 34, P(765, 290), null, 7], mastil: ['Mástil integrado', [.5, .12, .85], 46, P(998, 215), null, 12],
    puente: ['Puente de mando', [.8, .22, .75], 34, P(1115, 325, 20), null, 5], canon: ['Cañón de 76 mm', [.62, .3, .8], 17, P(1315, 385), null, 4], ancla: ['Ancla', [.45, .02, .9], 20, P(1363, 470, 50), null, 2], helices: ['Hélices y timones', [-.7, -.12, .75], 30, P(160, 562), bajo, 2]
  }
});
