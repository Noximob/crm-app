/** Sons e música feitos na hora (Web Audio): nada pra baixar, nada de terceiros. */
let ctx: AudioContext | null = null;
let ligado = true;
let mestre: GainNode | null = null;
let relogio: ReturnType<typeof setInterval> | null = null;
let batida = 0; let proxima = 0;

/** Chame dentro de um clique: o navegador só libera áudio depois de um gesto. */
export function prepararSom() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); mestre = ctx.createGain(); mestre.connect(ctx.destination); }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { ctx = null; }
}
export function ligarSom(v: boolean) { ligado = v; if (mestre && ctx) mestre.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05); }

function nota(freq: number, quando: number, dur: number, vol = 0.05, tipo: OscillatorType = 'square', ate?: number) {
  if (!ctx || !mestre || !ligado) return;
  const t = Math.max(ctx.currentTime, quando); const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(mestre); o.start(t); o.stop(t + dur + 0.03);
}
const ja = (d = 0) => (ctx?.currentTime || 0) + d;

// ── música de fundo: quatro acordes, baixo macio e um dedilhado que muda sozinho ──
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const ACORDES = [[53, 57, 60, 64], [55, 59, 62, 66], [52, 55, 59, 62], [57, 60, 64, 67]];
const DESENHO = [0, 2, 1, 3, 2, 3, 1, 2];
const COLCHEIA = 60 / 92 / 2;
function agendar() {
  if (!ctx || !ligado || document.hidden) { if (ctx) proxima = ctx.currentTime + 0.1; return; }
  while (proxima < ctx.currentTime + 0.5) {
    const compasso = Math.floor(batida / 8) % 4; const p = batida % 8; const a = ACORDES[compasso];
    if (p === 0) { nota(hz(a[0] - 12), proxima, COLCHEIA * 6, 0.05, 'sine'); a.slice(1).forEach((n) => nota(hz(n), proxima, COLCHEIA * 7.5, 0.011, 'triangle')); }
    if (p === 5) nota(hz(a[0] - 12), proxima, COLCHEIA * 2, 0.03, 'sine');
    const volta = Math.floor(batida / 32) % 4; if (volta !== 3 || p % 2 === 0) nota(hz(a[(DESENHO[p] + volta) % 4] + 12), proxima, 0.34, 0.017, 'triangle');
    if (volta > 0 && p % 4 === 2) nota(5200, proxima, 0.03, 0.004, 'square');
    batida++; proxima += COLCHEIA;
  }
}
export function musica(v: boolean) {
  if (relogio) { clearInterval(relogio); relogio = null; }
  if (v && ctx) { proxima = ctx.currentTime + 0.1; relogio = setInterval(agendar, 140); }
}

export const som = {
  ponto: () => { nota(988, ja(), 0.08, 0.045); nota(1319, ja(0.07), 0.24, 0.045); },
  /** cada moeda seguida soa um pouco mais aguda */
  moeda: (n = 0) => { const f = 880 * 2 ** (Math.min(12, n) / 12); nota(f, ja(), 0.07, 0.03, 'square'); nota(f * 1.5, ja(0.05), 0.14, 0.03, 'square'); },
  clique: () => nota(560, ja(), 0.05, 0.028, 'triangle'),
  erro: () => nota(220, ja(), 0.22, 0.045, 'sawtooth', 130),
  tocar: () => { for (let i = 0; i < 2; i++) { nota(440, ja(i * 0.5), 0.17, 0.035, 'sine'); nota(480, ja(i * 0.5 + 0.17), 0.17, 0.035, 'sine'); } },
  lead: () => [660, 880, 1175, 880, 1175].forEach((f, i) => nota(f, ja(i * 0.09), 0.13, 0.05, 'triangle')),
  venda: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => nota(f, ja(i * 0.12), 0.28, 0.05, 'square')),
  nivel: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => nota(f, ja(i * 0.08), 0.4, 0.045, 'triangle')),
  fogo: () => nota(900, ja(), 0.35, 0.03, 'sawtooth', 90),
  sino: () => { for (let i = 0; i < 3; i++) [880, 1318, 2217].forEach((f, k) => nota(f, ja(i * 0.42), 1.1, 0.05 / (k + 1), 'sine')); },
  gol: () => [392, 523, 659, 784, 784, 1047].forEach((f, i) => nota(f, ja(i * 0.1), 0.3, 0.05, 'square')),
  /** toca aqui: duas palmas secas */
  palma: () => { nota(1450, ja(), 0.05, 0.05, 'square', 600); nota(1650, ja(0.03), 0.05, 0.035, 'square', 700); },
  /** o tim-tim das garrafas */
  brinde: () => { nota(2093, ja(), 0.18, 0.035, 'sine'); nota(2637, ja(0.05), 0.24, 0.03, 'sine'); },
  /** a tampinha saindo da cerveja */
  abre: () => nota(1900, ja(), 0.14, 0.022, 'sawtooth', 500),
  cao: () => { nota(420, ja(), 0.1, 0.05, 'sawtooth', 240); nota(440, ja(0.16), 0.12, 0.05, 'sawtooth', 230); },
};
