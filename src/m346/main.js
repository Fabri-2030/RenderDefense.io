import { Vector3 } from 'three';
import { createViewer } from '../comun/visor.js';
import { buildJet, P } from './jet.js';
const V = (...a) => new Vector3(...a), mid = V(0, 21, 0), low = matchMedia('(pointer: coarse)').matches, jet = buildJet(low), aire = ['estudio', 'vuelo'], suelo = ['pista', 'estudio'];
window.__v = createViewer({
  title: 'M-346', ...jet, floorY: 0, shade: 9, frame: .56, hour: 9, modes: ['pista', 'vuelo', 'estudio'], start: 'tres',
  toggles: { cabina: ['Cabina abierta', false], tren: ['Tren de aterrizaje', true], piloto: ['Piloto', true], posq: ['Postquemador', true] },
  onMode: (m, st) => { st.tren = m !== 'vuelo'; st.posq = m === 'vuelo'; if (m === 'vuelo') st.cabina = false; },
  views: {
    tres: ['Tres cuartos', [.80, .2, -.62], 142, V(4, 20, 0)], perfil: ['Babor', [0, .04, -1], 148, mid], estribor: ['Estribor', [0, .04, 1], 148, mid], frente: ['Frente', [1, .06, 0], 150, V(0, 20, 0)], cola: ['Cola', [-.8, .3, -.6], 148, V(-6, 22, 0)],
    planta: ['Planta', [0, 1, .0012], 236, V(0, 15, 0)], panza: ['Panza', [.35, -.75, -.5], 185, V(0, 18, 0), aire]
  },
  details: {
    piloto: ['Pilotos', [.4, .5, -.78], 24, P(3.5, 2.35), null, 7], cabina: ['Cabina', [.45, .42, -.8], 36, P(3.5, 2.3), null, 8], asientos: ['Asientos', [.15, .75, -.65], 26, P(3.55, 2.2), null, 6], nariz: ['Nariz', [.75, .12, -.7], 32, P(1.1, 1.5), null, 5], toma: ['Toma de aire', [.75, .06, -.66], 24, P(5.1, 1.5, -.9), null, 5],
    deriva: ['Deriva', [-.25, .15, -.95], 40, P(9.9, 3.5), null, 16], ala: ['Ala', [.3, .75, -.6], 52, P(7.3, 1.95, -3), null, 3], toberas: ['Toberas', [-.92, .02, -.4], 24, P(9.9, 1.55), null, 4], tren: ['Tren principal', [.55, .02, -.83], 22, P(6.95, .7, -1), suelo, 4]
  }
});
