import { Vector3 } from 'three';
import { createViewer } from '../comun/visor.js';
import { buildJet, P } from './jet.js';
const V = (...a) => new Vector3(...a), mid = V(0, 21, 0), low = matchMedia('(pointer: coarse)').matches, aire = ['estudio', 'vuelo'], suelo = ['pista', 'estudio'];
window.__v = createViewer({
  title: 'C-130J', ...buildJet(low), floorY: 0, shade: 9, frame: .52, hour: 9.5, reach: 110, far: 1000, modes: ['vuelo', 'pista', 'estudio'], start: 'tres',
  toggles: { motores: ['Motores en marcha', true], tren: ['Tren de aterrizaje', false], rampa: ['Rampa y puerta', false], canones: ['Cañones AC-130', false], piloto: ['Pilotos', true] },
  onMode: (m, st) => { st.tren = m !== 'vuelo'; st.motores = m === 'vuelo'; if (m === 'vuelo') st.rampa = false; },
  views: {
    tres: ['Tres cuartos', [.8, .28, -.6], 215, V(2, 20, 0)], perfil: ['Babor', [0, .05, -1], 158, V(0, 25, 0)], estribor: ['Estribor', [0, .05, 1], 158, V(0, 25, 0)], frente: ['Frente', [1, .07, 0], 235, V(0, 22, 0)], cola: ['Cola', [-.8, .3, -.6], 225, V(-6, 22, 0)],
    planta: ['Planta', [0, 1, .0012], 340, V(0, 18, 0)], panza: ['Panza', [.35, -.75, -.5], 250, V(0, 18, 0), aire]
  },
  details: {
    cabina: ['Cabina', [.78, .22, -.62], 26, P(2.4, 3.3), null, 9], pilotos: ['Pilotos', [.95, .3, -.32], 14, P(2.5, 3.45), null, 4], nariz: ['Nariz', [.8, .06, -.7], 46, P(2.2, 2.3), null, 6], helices: ['Hélices', [.74, .12, -.68], 60, P(10, 3.9, -7.6), null, 4],
    ala: ['Ala', [.3, .72, -.62], 90, P(14, 4.9, -11), null, 4], deriva: ['Deriva', [-.25, .12, -.95], 62, P(26.8, 8.0), null, 16], rampa: ['Rampa', [-.93, .1, -.36], 48, P(20.5, 2.1), suelo, 3], canones: ['Cañones', [-.1, .05, -1], 34, P(16.2, 1.5, -2.2), null, 5], tren: ['Tren principal', [.5, .02, -.86], 34, P(12.6, 1.1, -2.4), suelo, 4]
  }
});
