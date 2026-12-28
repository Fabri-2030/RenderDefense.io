// Canvas tools for the painted sheets (panel lines, stencils, markings), in metres.
import * as T from 'three';
export const PALE = '#c9cdcf', L = 'rgba(22,24,26,.72)', L2 = 'rgba(22,24,26,.42)';
export function sheet(SHEET, h, ppm, flip) {
  const c = document.createElement('canvas'); c.width = Math.round(SHEET.len * ppm); c.height = Math.round(h * ppm); const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  const X = x => (flip ? SHEET.len - x - SHEET.lead : x + SHEET.lead) * ppm; return { c, g, X };
}
export const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; t.premultiplyAlpha = true; return t; };
export function tools(g, X, Y, ppm, flip) {
  const path = (pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); close && g.closePath(); };
  const pl = (pts, col = L, w = .008, close) => { g.strokeStyle = col; g.lineWidth = w * ppm; path(pts, close); g.stroke(); }, fill = (pts, col) => { g.fillStyle = col; path(pts, true); g.fill(); };
  const box = (x0, y0, x1, y1, col = L2, w = .008, r = .04) => { const a = Math.min(X(x0), X(x1)), b = Math.min(Y(y0), Y(y1)); g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); g.roundRect(a, b, Math.abs(X(x1) - X(x0)), Math.abs(Y(y1) - Y(y0)), r * ppm); g.stroke(); };
  const ring = (x, y, r, col = L2, w = .007) => { g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); g.arc(X(x), Y(y), r * ppm, 0, 7); g.stroke(); };
  const text = (s, x, y, h, col = PALE, o = {}) => { g.save(); g.translate(X(x), Y(y)); if (o.rot) g.rotate(o.rot); if (o.sk) g.transform(1, 0, o.sk, 1, 0, 0); if (o.wide) g.scale(o.wide, 1); g.font = `${o.w || 600} ${h * ppm}px "DIN Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  // low-visibility cockade
  const cockade = (x, y, r) => { for (const [k, c] of [[1, PALE], [.74, '#6d7276'], [.36, PALE]]) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), r * k * ppm, 0, 7); g.fill(); } };
  // tiny stencil notes
  const note = (x, y, n = 3, w = .16) => { for (let i = 0; i < n; i++) { let a = x; while (a < x + w * (1 - .2 * (i % 2))) { const l = .012 + .02 * Math.abs(Math.sin(a * 91 + i * 7)); g.strokeStyle = 'rgba(201,205,207,.75)'; g.lineWidth = .007 * ppm; g.lineCap = 'butt'; path([[a, y - i * .022], [a + l, y - i * .022]]); g.stroke(); a += l + .01; } } g.lineCap = 'round'; };
  return { pl, fill, box, ring, text, cockade, note };
}
