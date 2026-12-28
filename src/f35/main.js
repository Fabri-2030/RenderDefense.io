import { Vector3 } from 'three';
import { createViewer } from '../comun/visor.js';
import { buildJet, P } from './jet.js';
const V = (...a) => new Vector3(...a), mid = V(0, 21, 0), low = matchMedia('(pointer: coarse)').matches, aire = ['estudio', 'vuelo'], suelo = ['pista', 'estudio'];
window.__v = createViewer({
  title: 'F-35A', ...buildJet(low), floorY: 0, shade: 9, frame: .56, hour: 9.5, modes: ['vuelo', 'pista', 'estudio'], start: 'tres',
  toggles: { cabina: ['Cabina abierta', false], tren: ['Tren de aterrizaje', false], bodegas: ['Bodegas abiertas', false], piloto: ['Piloto', true], posq: ['Postquemador', true] },
  onMode: (m, st) => { st.tren = m !== 'vuelo'; st.posq = m === 'vuelo'; if (m === 'vuelo') st.cabina = false; },
  views: {
    tres: ['Tres cuartos', [.74, .3, -.66], 164, V(2, 20, 0)], perfil: ['Babor', [0, .04, -1], 176, mid], estribor: ['Estribor', [0, .04, 1], 176, mid], frente: ['Frente', [1, .06, 0], 160, V(0, 20, 0)], cola: ['Cola', [-.8, .32, -.6], 162, V(-6, 21, 0)],
    planta: ['Planta', [0, 1, .0012], 236, V(0, 15, 0)], panza: ['Panza', [.35, -.75, -.5], 196, V(0, 18, 0), aire]
  },
  details: {
    piloto: ['Piloto', [.4, .5, -.78], 17, P(3.55, 2.55), null, 8], cabina: ['Cabina', [.45, .42, -.8], 40, P(3.4, 2.4), null, 8], parado: ['Piloto en tierra', [.42, .1, -.9], 36, P(2.6, .9, -2.7), suelo, 2], nariz: ['Nariz', [.75, .1, -.7], 40, P(1.5, 1.8), null, 5], toma: ['Toma de aire', [.86, .08, -.5], 34, P(4.9, 1.65, -1.1), null, 4],
    bodegas: ['Bodegas', [.35, -.62, -.7], 62, P(8.8, 1.2, 0), aire], deriva: ['Derivas', [-.3, .22, -.92], 52, P(12.9, 3.0), null, 14], ala: ['Ala', [.3, .75, -.6], 62, P(9.8, 2.05, -3.2), null, 3], tobera: ['Tobera', [-.9, .14, -.42], 30, P(13.8, 1.85), null, 5], tren: ['Tren principal', [.55, .03, -.83], 28, P(9.3, .75, -1.8), suelo, 4]
  }
});
