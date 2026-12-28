import { Vector3 } from 'three';
import { createViewer } from '../comun/visor.js';
import { buildJet, P } from './jet.js';
const V = (...a) => new Vector3(...a), mid = V(0, 22, 0), low = matchMedia('(pointer: coarse)').matches, aire = ['estudio', 'vuelo'], suelo = ['pista', 'estudio'];
window.__v = createViewer({
  title: 'F-16BM', ...buildJet(low), floorY: 0, shade: 9, frame: .56, hour: 9.5, modes: ['vuelo', 'pista', 'estudio'], start: 'tres',
  toggles: { cabina: ['Cabina abierta', false], tren: ['Tren de aterrizaje', false], armas: ['Armamento', true], piloto: ['Piloto', true], posq: ['Postquemador', true] },
  onMode: (m, st) => { st.tren = m !== 'vuelo'; st.posq = m === 'vuelo'; if (m === 'vuelo') st.cabina = false; },
  views: {
    tres: ['Tres cuartos', [.74, .3, -.66], 158, V(2, 21, 0)], perfil: ['Babor', [0, .04, -1], 172, mid], estribor: ['Estribor', [0, .04, 1], 172, mid], frente: ['Frente', [1, .06, 0], 158, V(0, 21, 0)], cola: ['Cola', [-.8, .32, -.6], 158, V(-6, 22, 0)],
    planta: ['Planta', [0, 1, .0012], 230, V(0, 15, 0)], panza: ['Panza', [.35, -.75, -.5], 190, V(0, 18, 0), aire]
  },
  details: {
    piloto: ['Pilotos', [.4, .5, -.78], 26, P(4.75, 2.75), null, 7], cabina: ['Cabina', [.45, .42, -.8], 44, P(4.5, 2.6), null, 8], asientos: ['Asientos', [.2, .75, -.62], 30, P(4.7, 2.5), null, 6], nariz: ['Nariz', [.75, .16, -.7], 38, P(1.3, 1.8), null, 5], toma: ['Toma de aire', [.8, -.1, -.6], 30, P(4.6, 1.35, -.3), null, 4],
    deriva: ['Deriva', [-.2, .15, -.95], 44, P(12.4, 3.8), null, 14], ala: ['Ala', [.3, .75, -.6], 56, P(8.8, 1.85, -3), null, 3], misiles: ['Misiles', [.7, .12, -.72], 40, P(8.8, 1.7, -4.2), null, 3], tobera: ['Tobera', [-.9, .12, -.42], 26, P(13.6, 1.85), null, 5], tren: ['Tren principal', [.55, .03, -.83], 28, P(8.6, .7, -.9), suelo, 4]
  }
});
