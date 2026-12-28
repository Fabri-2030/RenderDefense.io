import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildSub, P } from './sub.js';
const mid = P(940, 500), bajo = ['sumergido', 'estudio'];
window.__v = createViewer({
  title: 'Scorpène', Water, ...buildSub(), floorY: -9.6, shade: 5, reach: 64, hour: 9.5, modes: ['mar', 'sumergido', 'estudio'], start: 'tres', wake: [48.3, 4, 38, 13, 24],
  toggles: { mastiles: ['Mástiles', true] },
  views: {
    tres: ['Tres cuartos', [.80, .32, -.66], 112, P(920, 480)], estribor: ['Estribor', [0, .05, 1], 124, mid], babor: ['Babor', [0, .05, -1], 124, mid], proa: ['Proa', [1, .1, 0], 46, P(600, 440)], popa: ['Popa', [-.86, .3, -.55], 84, P(1300, 500), bajo],
    planta: ['Planta', [0, 1, .0012], 124, P(940, 491)], alta: ['Desde arriba', [-.45, .6, .7], 118, P(920, 470)], quilla: ['Quilla', [-.55, -.42, .8], 118, P(950, 500), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    vela: ['Vela', [.72, .24, -.72], 30, P(680, 380), null, 6], mastiles: ['Mástiles', [.7, .28, -.7], 13, P(676, 290), null, 3], planos: ['Planos de la vela', [.7, .5, -.6], 15, P(588, 371, -45), null, 1], puente: ['Puente', [.75, .55, .5], 14, P(605, 335), null, 1],
    rescate: ['Asiento de rescate', [-.5, .6, -.65], 20, P(1036, 446), null, 1], proa: ['Tubos de torpedo', [.62, .1, -.8], 24, P(190, 545), bajo, 4], sonar: ['Sonar de flanco', [.3, .05, -1], 40, P(636, 567, -78), bajo, 2],
    timones: ['Timones', [-.6, .34, -.75], 32, P(1655, 540), bajo, 6], helice: ['Hélice', [-.86, .2, -.48], 13, P(1762, 551), bajo, 3]
  }
});
