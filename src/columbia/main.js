import { Vector3 } from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createViewer } from '../comun/visor.js';
import { buildSub, P } from './sub.js';
const V = (...a) => new Vector3(...a), mid = V(0, 3, 0), bajo = ['sumergido', 'estudio'];
window.__v = createViewer({
  title: 'Columbia', Water, ...buildSub(), floorY: -8.6, shade: 5, reach: 88, hour: 9.5, modes: ['mar', 'sumergido', 'estudio'], start: 'tres', wake: [68.6, 5.3, 62, 16, 30],
  toggles: { tapas: ['Compuertas', true], todas: ['Abrir las 16', false] },
  views: {
    tres: ['Tres cuartos', [.80, .3, -.66], 150, V(2, 3, 0)], estribor: ['Estribor', [0, .05, 1], 172, mid], babor: ['Babor', [0, .05, -1], 172, mid], proa: ['Proa', [1, .1, 0], 70, V(20, 5, 0)], popa: ['Popa', [-.86, .3, -.55], 118, V(-22, 2, 0), bajo],
    planta: ['Planta', [0, 1, .0012], 172, V(0, 0, 0)], alta: ['Desde arriba', [-.45, .6, .7], 165, V(0, 2, 0)], quilla: ['Quilla', [-.55, -.42, .8], 165, V(0, 0, 0), bajo]
  },
  // label, direction, width, target, modes where it is visible, height of the tag
  details: {
    domo: ['Domo de proa', [.8, .18, -.6], 34, P(5, 1), null, 5], torpedos: ['Tubos de torpedo', [.35, -.08, -1], 24, P(16, -1.8, -5), bajo, 1], vela: ['Vela', [.7, .25, -.75], 36, P(33.5, 13), null, 7], mastiles: ['Mástiles', [.7, .2, -.7], 18, P(33, 18), null, 4],
    planos: ['Planos de la vela', [.75, .45, -.6], 24, P(33, 12.7, -3), null, 1], compuertas: ['Compuertas', [-.4, .62, .75], 38, P(68, 7.8), null, 3], celdas: ['Celdas', [.3, 1, -.45], 13, P(77.2, 7.6, -1.9), null, 0], joroba: ['Final de la cubierta', [-.6, .5, -.65], 48, P(127, 6), null, 2],
    timones: ['Timones en X', [-.6, .32, -.75], 40, P(157, 0), bajo, 6], propulsor: ['Propulsor', [-.9, .16, -.42], 17, P(165, 0), bajo, 3]
  }
});
