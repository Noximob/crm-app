/** Onde dá pra pisar e como chegar lá. Sem 3D: dá pra testar no Node. */
export interface Bloco { x0: number; x1: number; z0: number; z1: number }
export interface Limites { x0: number; x1: number; z0: number; z1: number }
export type Ponto = [number, number];

export const RAIO = 0.4;
const Q = 2; // células por metro

export class Grade {
  readonly w: number; readonly h: number;
  private cheia: Uint8Array;
  constructor(private blocos: Bloco[], private lim: Limites) {
    this.w = Math.round((lim.x1 - lim.x0) * Q); this.h = Math.round((lim.z1 - lim.z0) * Q);
    this.cheia = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (this.bate(...this.centro(j * this.w + i), RAIO + 0.03)) this.cheia[j * this.w + i] = 1;
  }
  bate(x: number, z: number, r = RAIO): boolean {
    const l = this.lim;
    if (x < l.x0 + r || x > l.x1 - r || z < l.z0 + r || z > l.z1 - r) return true;
    return this.blocos.some((p) => x > p.x0 - r && x < p.x1 + r && z > p.z0 - r && z < p.z1 + r);
  }
  private centro(c: number): Ponto { return [this.lim.x0 + ((c % this.w) + 0.5) / Q, this.lim.z0 + (Math.floor(c / this.w) + 0.5) / Q]; }
  /** A célula livre mais perto do ponto */
  private celula(x: number, z: number): number {
    const i = Math.max(0, Math.min(this.w - 1, Math.floor((x - this.lim.x0) * Q)));
    const j = Math.max(0, Math.min(this.h - 1, Math.floor((z - this.lim.z0) * Q)));
    if (!this.cheia[j * this.w + i]) return j * this.w + i;
    let melhor = -1; let d0 = Infinity;
    for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) {
      const ii = i + a; const jj = j + b;
      if (ii < 0 || jj < 0 || ii >= this.w || jj >= this.h || this.cheia[jj * this.w + ii]) continue;
      const d = a * a + b * b; if (d < d0) { d0 = d; melhor = jj * this.w + ii; }
    }
    return melhor < 0 ? j * this.w + i : melhor;
  }
  /** Dá pra ir em linha reta? */
  livre(a: Ponto, b: Ponto): boolean {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.ceil(d / 0.18);
    for (let i = 1; i < n; i++) { const k = i / n; if (this.bate(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, RAIO + 0.02)) return false; }
    return true;
  }
  /** A* com fila de prioridade, depois estica o fio pra andar reto. Vazio = não tem como chegar. */
  rota(x0: number, z0: number, x1: number, z1: number): Ponto[] {
    const { w, h } = this; const ini = this.celula(x0, z0); const fim = this.celula(x1, z1);
    if (ini === fim) return [[x1, z1]].filter(([x, z]) => !this.bate(x!, z!)) as Ponto[];
    const fx = fim % w; const fz = Math.floor(fim / w);
    const dist = (c: number) => Math.hypot((c % w) - fx, Math.floor(c / w) - fz);
    const custo = new Float32Array(w * h).fill(Infinity); const veio = new Int32Array(w * h).fill(-1); const feito = new Uint8Array(w * h);
    const fila: [number, number][] = [];
    const poe = (p: number, c: number) => { fila.push([p, c]); let i = fila.length - 1; while (i > 0) { const m = (i - 1) >> 1; if (fila[m][0] <= fila[i][0]) break; [fila[m], fila[i]] = [fila[i], fila[m]]; i = m; } };
    const tira = () => { const t = fila[0]; const u = fila.pop()!; if (fila.length) { fila[0] = u; let i = 0; for (;;) { const a = 2 * i + 1; const b = a + 1; let m = i; if (a < fila.length && fila[a][0] < fila[m][0]) m = a; if (b < fila.length && fila[b][0] < fila[m][0]) m = b; if (m === i) break; [fila[m], fila[i]] = [fila[i], fila[m]]; i = m; } } return t[1]; };
    custo[ini] = 0; poe(dist(ini), ini);
    while (fila.length) {
      const c = tira(); if (c === fim) break; if (feito[c]) continue; feito[c] = 1;
      const cx = c % w; const cz = Math.floor(c / w);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue; const nx = cx + a; const nz = cz + b;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h || this.cheia[nz * w + nx]) continue;
        if (a && b && (this.cheia[cz * w + nx] || this.cheia[nz * w + cx])) continue;
        const n = nz * w + nx; const g = custo[c] + (a && b ? 1.4142 : 1);
        if (g < custo[n]) { custo[n] = g; veio[n] = c; poe(g + dist(n), n); }
      }
    }
    if (veio[fim] < 0) return [];
    const pts: Ponto[] = []; for (let c = fim; c !== ini; c = veio[c]) pts.push(this.centro(c));
    pts.reverse(); if (!this.bate(x1, z1)) pts.push([x1, z1]);
    const sai: Ponto[] = []; let de: Ponto = [x0, z0]; let i = 0;
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !this.livre(de, pts[j])) j = i + ((j - i) >> 1); sai.push(pts[j]); de = pts[j]; i = j + 1; }
    return sai;
  }
}
