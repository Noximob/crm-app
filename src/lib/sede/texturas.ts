/** Texturas desenhadas na hora em canvas: nada pra baixar, nada de terceiros.
 *  São quase brancas de propósito: a cor vem do material, então uma textura
 *  serve pra qualquer sala. */
import * as THREE from 'three';

type Desenho = (g: CanvasRenderingContext2D, n: number, r: () => number) => void;
const cinza = (v: number) => `rgb(${v},${v},${v})`;

const DESENHOS: Record<string, Desenho> = {
  madeira: (g, n, r) => {
    const t = 7; const h = n / t;
    for (let i = 0; i < t; i++) {
      const corte = ((i * 0.37) % 1) * n;
      for (const [a, b] of [[0, corte], [corte, n]]) {
        const base = 196 + Math.floor(r() * 46); g.fillStyle = cinza(base); g.fillRect(a, i * h, b - a, h); g.save(); g.beginPath(); g.rect(a, i * h, b - a, h); g.clip();
        for (let k = 0; k < 13; k++) { const y = i * h + r() * h; g.strokeStyle = `rgba(70,40,20,${0.05 + r() * 0.13})`; g.lineWidth = 0.6 + r() * 1.5; g.beginPath(); for (let x = a; x <= b + 8; x += 12) g.lineTo(x, y + Math.sin(x * 0.018 + k) * 2.4 + Math.sin(x * 0.05 + i) * 1.1); g.stroke(); }
        if (r() > 0.6) { const kx = a + r() * (b - a); const ky = i * h + h * (0.3 + r() * 0.4); for (let q = 4; q > 0; q--) { g.strokeStyle = 'rgba(70,40,20,.16)'; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, q * 4, q * 2, 0, 0, 7); g.stroke(); } } g.restore();
      }
      g.fillStyle = 'rgba(40,22,10,.34)'; g.fillRect(0, i * h, n, 1.6); g.fillRect(corte, i * h, 1.6, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, i * h + 2, n, 1);
    }
  },
  carpete: (g, n, r) => {
    g.fillStyle = cinza(226); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},.13)`; g.fillRect(r() * n, r() * n, 2, 2); }
    for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '20,20,30'},.09)`; g.fillRect(r() * n, r() * n, 1.4, 1.4); }
  },
  ladrilho: (g, n, r) => {
    const q = n / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = cinza(((i + j) % 2 ? 222 : 246) - Math.floor(r() * 8)); g.fillRect(i * q, j * q, q, q); g.save(); g.beginPath(); g.rect(i * q, j * q, q, q); g.clip(); for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(80,80,100,.07)'; g.lineWidth = 1 + r() * 2; g.beginPath(); let vx = i * q + r() * q; let vy = j * q; g.moveTo(vx, vy); while (vy < (j + 1) * q) { vx += (r() - 0.5) * 26; vy += 14; g.lineTo(vx, vy); } g.stroke(); } g.restore();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(i * q + 3, j * q + 3, q - 6, 2);
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; g.strokeRect(i * q, j * q, q, q);
    }
  },
  /** Calçada de Barcelona: ladrilho hidráulico cinza com a flor em relevo. Quatro cantos fecham um círculo entre ladrilhos. */
  pedra: (g, n, r) => {
    const t = 8; const q = n / t; g.fillStyle = cinza(150); g.fillRect(0, 0, n, n);
    for (let j = 0; j < t; j++) for (let i = 0; i < t; i++) {
      const x = i * q; const y = j * q; const c = 214 + Math.floor(r() * 16); const cx = x + q / 2; const cy = y + q / 2;
      g.fillStyle = cinza(c); g.fillRect(x + 1.2, y + 1.2, q - 2.4, q - 2.4);
      g.save(); g.beginPath(); g.rect(x + 1.2, y + 1.2, q - 2.4, q - 2.4); g.clip();
      // pétalas nas diagonais (claras) e o miolo (escuro), como a flor do panot
      g.fillStyle = cinza(Math.min(255, c + 14));
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * q * 0.2, cy + Math.sin(a) * q * 0.2, q * 0.17, q * 0.075, a, 0, 7); g.fill(); }
      g.fillStyle = cinza(c - 22); g.beginPath(); g.arc(cx, cy, q * 0.075, 0, 7); g.fill();
      // quartos de círculo nos cantos: com o vizinho, vira um círculo inteiro
      g.strokeStyle = cinza(c - 18); g.lineWidth = q * 0.045;
      for (const [ax, ay] of [[x, y], [x + q, y], [x, y + q], [x + q, y + q]]) { g.beginPath(); g.arc(ax, ay, q * 0.2, 0, 7); g.stroke(); }
      for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '60,60,64'},${0.03 + r() * 0.05})`; const sz = 1 + r() * 4; g.fillRect(x + r() * q, y + r() * q, sz, sz); }
      g.restore();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 2, y + 1.6, q - 4, 1.2);
    }
  },
  cimento: (g, n, r) => {
    g.fillStyle = cinza(232); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; const s = r() * 9; g.fillRect(r() * n, r() * n, s, s); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.strokeRect(0, 0, n, n);
  },
  metal: (g, n) => {
    g.fillStyle = cinza(214); g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(255,255,255,.5)';
    const q = n / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate((i + 0.5) * q, (j + 0.5) * q); g.rotate((i + j) % 2 ? 0.8 : -0.8); g.fillRect(-q / 3.4, -2, q / 1.7, 4); g.restore(); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(0, 0, n, n);
  },
  grama: (g, n, r) => {
    g.fillStyle = 'rgb(214,220,196)'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 130; i++) { const s = 12 + r() * 46; const m = r(); g.fillStyle = m > 0.6 ? 'rgba(255,250,200,.07)' : m > 0.3 ? 'rgba(60,90,40,.07)' : 'rgba(150,120,60,.05)'; g.beginPath(); g.ellipse(r() * n, r() * n, s, s * 0.6, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 7200; i++) { const m = r(); g.strokeStyle = m > 0.62 ? `rgba(255,255,214,${0.1 + r() * 0.2})` : `rgba(38,62,24,${0.08 + r() * 0.17})`; g.lineWidth = 0.7 + r() * 0.8; const x = r() * n; const y = r() * n; const h = 3 + r() * 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 3, y - h * 0.6, x + (r() - 0.5) * 6, y - h); g.stroke(); }
  },
  areia: (g, n, r) => {
    g.fillStyle = cinza(240); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 4200; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '120,80,30'},.16)`; g.fillRect(r() * n, r() * n, 2, 2); }
    g.strokeStyle = 'rgba(120,80,30,.09)'; g.lineWidth = 5;
    for (let i = 0; i < 7; i++) { g.beginPath(); for (let x = 0; x <= n; x += 16) g.lineTo(x, i * n / 7 + Math.sin(x / n * Math.PI * 4 + i) * 8); g.stroke(); }
  },
  tijolo: (g, n, r) => {
    g.fillStyle = cinza(238); g.fillRect(0, 0, n, n);
    const h = n / 10; const w = n / 5;
    for (let j = 0; j < 10; j++) for (let i = -1; i < 6; i++) { g.fillStyle = cinza(176 + Math.floor(r() * 46)); g.fillRect(i * w + (j % 2 ? w / 2 : 0) + 2, j * h + 2, w - 4, h - 4); }
  },
  ripado: (g, n, r) => {
    const t = 16; const w = n / t; g.fillStyle = 'rgb(74,66,60)'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < t; i++) { const c = 206 + Math.floor(r() * 34); const x = i * w; const gr = g.createLinearGradient(x, 0, x + w * 0.74, 0); gr.addColorStop(0, cinza(c - 34)); gr.addColorStop(0.25, cinza(c + 8)); gr.addColorStop(0.8, cinza(c)); gr.addColorStop(1, cinza(c - 52)); g.fillStyle = gr; g.fillRect(x, 0, w * 0.74, n); for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(70,40,20,${0.05 + r() * 0.1})`; g.lineWidth = 0.8; const px = x + r() * w * 0.7; g.beginPath(); for (let y = 0; y <= n; y += 24) g.lineTo(px + Math.sin(y * 0.02 + k) * 1.4, y); g.stroke(); } }
  },
  reboco: (g, n, r) => {
    g.fillStyle = cinza(232); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) { const c = r() > 0.5 ? '255,255,255' : '60,50,40'; g.strokeStyle = `rgba(${c},${0.02 + r() * 0.045})`; g.lineWidth = 5 + r() * 16; const x = r() * n; const y = r() * n; const a = r() * 6.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 36, y + Math.sin(a) * 36, x + Math.cos(a + 0.7) * 80, y + Math.sin(a + 0.7) * 80); g.stroke(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '50,40,30'},.06)`; g.fillRect(r() * n, r() * n, 1.6, 1.6); }
  },
  concreto: (g, n, r) => {
    g.fillStyle = cinza(220); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) { const s = 30 + r() * 110; const x = r() * n; const y = r() * n; const c = r() > 0.5 ? '255,255,255' : '50,52,58'; for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s); gr.addColorStop(0, `rgba(${c},.07)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2); } }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(30,32,38,${r() * 0.1})`; const s = 0.8 + r() * 1.8; g.fillRect(r() * n, r() * n, s, s); }
    g.strokeStyle = 'rgba(30,30,36,.24)'; g.lineWidth = 2.4; g.strokeRect(0, 0, n, n / 2); g.strokeRect(0, n / 2, n, n / 2); g.fillStyle = 'rgba(30,30,36,.34)'; for (const y of [n * 0.12, n * 0.38, n * 0.62, n * 0.88]) for (const x of [n * 0.12, n * 0.88]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  },
  azulejo: (g, n, r) => {
    g.fillStyle = cinza(196); g.fillRect(0, 0, n, n); const h = n / 10; const w = n / 5;
    for (let j = 0; j < 10; j++) for (let i = -1; i < 6; i++) { const x = i * w + (j % 2 ? w / 2 : 0) + 1.6; const y = j * h + 1.6; const c = 238 + Math.floor(r() * 14); const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, cinza(Math.min(255, c + 6))); gr.addColorStop(1, cinza(c - 12)); g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w - 3.2, h - 3.2, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 4, y + 3, w - 12, 2); }
  },
  listra: (g, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(0,0,0,.12)'; g.globalAlpha = 0.4; for (let i = 0; i < 8; i++) g.fillRect(i * n / 8, 0, n / 16, n); g.globalAlpha = 1; for (let i = 0; i < 5000; i++) { g.fillStyle = 'rgba(0,0,0,.025)'; g.fillRect(i * 97 % n, i * 61 % n, 2, 2); } },
};

const cache = new Map<string, THREE.CanvasTexture>();
export function textura(nome: keyof typeof DESENHOS | string, repX = 1, repY = 1): THREE.Texture {
  let base = cache.get(nome);
  if (!base) {
    const n = 512; const c = document.createElement('canvas'); c.width = c.height = n;
    let s = 1234 + nome.length * 77;
    DESENHOS[nome](c.getContext('2d')!, n, () => { s = (s * 16807) % 2147483647; return s / 2147483647; });
    base = new THREE.CanvasTexture(c);
    base.colorSpace = THREE.SRGBColorSpace; base.wrapS = base.wrapT = THREE.RepeatWrapping; base.anisotropy = 8;
    cache.set(nome, base);
  }
  const t = base.clone(); t.repeat.set(repX, repY); t.needsUpdate = true;
  return t;
}
/** Mapa de relevo pra água: soma de ondas que emenda nas bordas */
export function ondas(repX: number, repY: number): THREE.Texture {
  const n = 256; const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; const im = g.createImageData(n, n); const w = (Math.PI * 2) / n;
  const alt = (x: number, y: number) => Math.sin(x * w * 3 + Math.sin(y * w * 2) * 1.6) * 0.5 + Math.sin(y * w * 5 + Math.sin(x * w * 3) * 1.3) * 0.4 + Math.sin((x + y) * w * 7 + Math.cos(y * w * 4)) * 0.24 + Math.sin((x * 2 - y) * w * 11) * 0.1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (alt(x + 1, y) - alt(x - 1, y)) * 3.4; const dy = (alt(x, y + 1) - alt(x, y - 1)) * 3.4; const l = Math.hypot(dx, dy, 1); const i = (y * n + x) * 4; im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY); t.anisotropy = 8; return t;
}
export function limparTexturas() { cache.forEach((t) => t.dispose()); cache.clear(); }

/** Tela com desenho livre (placas, quadros, monitores) */
export function painel(w: number, h: number, desenhar: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenhar(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export const FONTE = "Rajdhani, 'Arial Narrow', Arial, sans-serif";
