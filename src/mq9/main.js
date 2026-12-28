import { Vector3 } from 'three';
import { createViewer } from '../comun/visor.js';
import { buildJet, P } from './jet.js';
const V = (...a) => new Vector3(...a), mid = V(0, 18, 0), low = matchMedia('(pointer: coarse)').matches, aire = ['estudio', 'vuelo'], suelo = ['pista', 'estudio'];
window.__v = createViewer({
  title: 'MQ-9', ...buildJet(low), floorY: 0, shade: 9, frame: .5, hour: 9.5, reach: 140, far: 1000, modes: ['vuelo', 'pista', 'estudio'], start: 'tres',
  toggles: { tren: ['Tren de aterrizaje', false], armas: ['Armamento', true] },
  onMode: (m, st) => { st.tren = m !== 'vuelo'; },
  views: {
    tres: ['Tres cuartos', [.8, .26, -.58], 262, V(2, 19, 0)], perfil: ['Babor', [0, .05, -1], 150, mid], estribor: ['Estribor', [0, .05, 1], 150, mid], frente: ['Frente', [1, .06, 0], 285, mid], cola: ['Cola', [-.8, .3, -.6], 205, V(-4, 19, 0)],
    planta: ['Planta', [0, 1, .0012], 290, V(0, 15, 0)], panza: ['Panza', [.35, -.75, -.5], 225, V(0, 16, 0), aire]
  },
  details: {
    radomo: ['Radomo', [.75, .22, -.7], 48, P(1.5, 1.85), null, 6], sensor: ['Sensor óptico', [.86, -.05, -.55], 20, P(1.02, 1.15), null, 0], antenas: ['Antenas', [.45, .4, -.8], 34, P(3.6, 2.15), null, 4],
    misiles: ['Misiles', [.6, .02, -.8], 46, P(5.6, 1.45, -3), null, -4], ala: ['Ala', [.35, .7, -.62], 110, P(5.6, 1.8, -7), null, 3], motor: ['Motor', [-.55, .45, -.75], 44, P(9, 2.2), null, 8], cola: ['Cola en V', [-.35, .3, -.9], 84, P(9, 2.4), null, 18], helice: ['Hélice', [-.8, .15, -.6], 46, P(10.3, 1.95), null, -4], tren: ['Tren principal', [.9, .04, -.5], 40, P(5.3, .85, -1), suelo, -4]
  }
});
