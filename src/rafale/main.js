import { Vector3 } from 'three';
import { createViewer } from '../comun/visor.js';
import { buildJet, P } from './jet.js';
const V = (...a) => new Vector3(...a), mid = V(0, 24, 0), low = matchMedia('(pointer: coarse)').matches, aire = ['estudio', 'vuelo'], suelo = ['pista', 'estudio'];
window.__v = createViewer({
  title: 'Rafale C', ...buildJet(low), floorY: 0, shade: 9, frame: .56, hour: 9.5, modes: ['vuelo', 'pista', 'estudio'], start: 'tres',
  toggles: { cabina: ['Cabina abierta', false], tren: ['Tren de aterrizaje', false], armas: ['Armamento', true], piloto: ['Piloto', true], posq: ['Postquemador', true] },
  onMode: (m, st) => { st.tren = m !== 'vuelo'; st.posq = m === 'vuelo'; if (m === 'vuelo') st.cabina = false; },
  views: {
    tres: ['Tres cuartos', [.74, .3, -.66], 168, V(0, 22, 0)], perfil: ['Babor', [0, .04, -1], 176, mid], estribor: ['Estribor', [0, .04, 1], 176, mid], frente: ['Frente', [1, .06, 0], 168, V(0, 23, 0)], cola: ['Cola', [-.8, .32, -.6], 168, V(-6, 23, 0)],
    planta: ['Planta', [0, 1, .0012], 246, V(0, 15, 0)], panza: ['Panza', [.35, -.75, -.5], 200, V(0, 18, 0), aire]
  },
  details: {
    piloto: ['Piloto', [.4, .5, -.78], 24, P(4.25, 2.7), null, 7], cabina: ['Cabina', [.45, .42, -.8], 44, P(4.4, 2.6), null, 8], sonda: ['Sonda de reabastecimiento', [.7, .25, .68], 32, P(1.9, 2.6, .2), null, 5], canard: ['Canard', [.5, .55, -.68], 40, P(6, 2.3, -1.6), null, 3], toma: ['Toma de aire', [.85, -.06, -.52], 28, P(5.3, 1.75, -.7), null, 4],
    ala: ['Ala', [.3, .75, -.6], 62, P(11, 1.95, -3), null, 3], misiles: ['Misiles y bombas', [.75, -.06, -.66], 52, P(11, 1.6, -4), null, 3], deriva: ['Deriva', [-.2, .15, -.95], 46, P(13.2, 3.9), null, 14], toberas: ['Toberas', [-.9, .14, -.42], 32, P(14.4, 2.0), null, 5], tren: ['Tren principal', [.95, -.05, -.24], 34, P(9.95, .8, -1.2), suelo, 4]
  }
});
