/** Os clientes na rua (com o sinal em cima da cabeça) e a costela de fogo de chão da meta da semana. */
import * as THREE from 'three';
import { Boneco, type Estado } from './boneco';
import { fichaDe, type Perfil } from './rua';
import { painel } from './texturas';
import type { Obra } from './obra';
import { visualCliente } from './perfis';
import type { Visual } from './salas';

export { visualCliente };

/** Desenho do sinal: o mesmo no mundo, no cartão e no mapa */
export function desenharSinal(g: CanvasRenderingContext2D, p: Perfil, n: number, vip = false) {
  const f = fichaDe(p); const c = n / 2; g.save(); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c * 0.9, n * 0.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(c - n * 0.13, n * 0.8); g.lineTo(c, n * 0.98); g.lineTo(c + n * 0.13, n * 0.8); g.fill(); g.fillStyle = f.cor; g.beginPath(); g.arc(c, c * 0.9, n * 0.34, 0, 7); g.fill(); if (vip) { g.strokeStyle = '#ffe08a'; g.lineWidth = n * 0.045; g.beginPath(); g.arc(c, c * 0.9, n * 0.43, 0, 7); g.stroke(); }
  g.translate(c, c * 0.9); g.scale(n / 100, n / 100); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 6;
  const L = (pts: [number, number][], fecha = false) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (fecha) g.closePath(); g.stroke(); };
  if (f.sinal === '!' || f.sinal === '?') { g.font = "700 58px Rajdhani, 'Arial Narrow', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.sinal, 0, 3); } else if (f.sinal === 'relogio') { g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke(); L([[0, -10], [0, 1], [8, 6]]); } else if (f.sinal === 'fone') { g.beginPath(); g.roundRect(-10, -19, 20, 38, 5); g.stroke(); L([[-3, 12], [3, 12]]); } else if (f.sinal === 'casa') { L([[-19, 0], [0, -17], [19, 0]]); L([[-13, -3], [-13, 16], [13, 16], [13, -3]]); } else if (f.sinal === 'papel') { L([[-13, -18], [6, -18], [14, -9], [14, 18], [-13, 18]], true); g.lineWidth = 4; L([[-6, -3], [7, -3]]); L([[-6, 6], [7, 6]]); } else if (f.sinal === 'chave') { g.beginPath(); g.arc(-9, 0, 9, 0, 7); g.stroke(); L([[1, 0], [20, 0], [20, 8]]); L([[12, 0], [12, 7]]); } else { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 9 : 21; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  g.restore();
}
const sinais = new Map<string, THREE.SpriteMaterial>();
const sinal = (p: Perfil, vip: boolean) => { const k = `${p}${vip}`; if (!sinais.has(k)) { const t = painel(160, 160, (g) => desenharSinal(g, p, 160, vip)); sinais.set(k, new THREE.SpriteMaterial({ map: t, transparent: true, toneMapped: false, fog: false })); } return sinais.get(k)!; };
export function limparSinais() { sinais.forEach((m) => { m.map?.dispose(); m.dispose(); }); sinais.clear(); }

export class Cliente3D {
  b: Boneco; raiz: THREE.Group; private s: THREE.Sprite; private extras: THREE.Mesh[] = [];
  constructor(private ob: Obra, readonly perfil: Perfil, readonly vip: boolean, id: string, visual?: Visual) {
    this.b = new Boneco(ob, visual || visualCliente(perfil, id)); this.raiz = this.b.raiz; this.b.semCracha();
    this.s = new THREE.Sprite(sinal(perfil, vip)); this.s.scale.setScalar(vip ? 0.62 : 0.52); this.s.position.y = 2.72; this.s.renderOrder = 6; this.raiz.add(this.s);
    const [mE, mD, tr] = this.b.maos(); const p = (pai: THREE.Object3D, g: THREE.BufferGeometry, cor: string, x: number, y: number, z: number, o: { r?: [number, number, number]; liso?: boolean; brilho?: number } = {}) => { const m = new THREE.Mesh(g, ob.mat(cor, o.brilho || 0, o.liso, true)); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); m.castShadow = !ob.leve; pai.add(m); this.extras.push(m); return m; }; const cx = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d); const cil = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a, b, h, 14);
    if (perfil === 'novo') { p(mE, cil(0.055, 0.045, 0.17), '#f7efe2', 0, -0.5, 0.1); p(mE, cil(0.058, 0.058, 0.03), '#6b4a33', 0, -0.41, 0.1); p(mD, cx(0.13, 0.07, 0.13), '#2d2440', 0, -0.33, 0); }
    if (perfil === 'retorno') p(mD, cx(0.1, 0.2, 0.03), '#23202c', 0, -0.52, 0.02, { liso: true });
    if (perfil === 'proposta' || perfil === 'venda') { const g = perfil === 'venda' ? '#d9a62e' : '#b3423f'; p(tr, cx(0.085, 0.34, 0.03), g, 0, 1.0, 0.262); p(tr, cx(0.16, 0.05, 0.03), '#ffffff', 0, 1.19, 0.2); }
    if (perfil === 'proposta') { p(mE, cx(0.1, 0.3, 0.44), '#6b4a33', 0, -0.68, 0.02); p(mE, cx(0.04, 0.07, 0.14), '#3a2a20', 0, -0.51, 0.02); }
    if (perfil === 'visita') p(mE, cx(0.24, 0.32, 0.03), '#f7efe2', 0, -0.52, 0.12, { r: [-0.5, 0.2, 0] });
    if (perfil === 'duvida') p(mE, cx(0.22, 0.28, 0.07), '#a5483f', 0, -0.52, 0.1, { r: [-0.4, 0, 0] });
    if (perfil === 'dono') { p(this.raiz, cx(0.07, 1.2, 0.07), '#7a5638', 0.75, 0.6, 0.05); p(this.raiz, cx(0.72, 0.42, 0.05), '#f7efe2', 0.75, 1.05, 0.1); const t = painel(180, 105, (g) => { g.fillStyle = '#f7efe2'; g.fillRect(0, 0, 180, 105); g.fillStyle = '#b3423f'; g.font = "700 46px Rajdhani, 'Arial Narrow', sans-serif"; g.textAlign = 'center'; g.fillText('VENDE', 90, 66); }); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.38), new THREE.MeshLambertMaterial({ map: t })); q.position.set(0.75, 1.05, 0.127); this.raiz.add(q); this.extras.push(q); }
    if (perfil === 'venda') { p(mD, new THREE.TorusGeometry(0.07, 0.022, 8, 18), '#e8b23a', 0, -0.52, 0.06, { liso: true, brilho: 0.3 }); p(mD, cx(0.03, 0.16, 0.03), '#e8b23a', 0, -0.66, 0.06, { liso: true, brilho: 0.3 }); }
  }
  animar(t: number, dt: number, e: Estado, perto: boolean) { const p = this.perfil; const parado: Estado = p === 'retorno' ? 'fone' : p === 'novo' ? 'pressa' : p === 'atrasado' || p === 'duvida' ? 'bracos' : 'parado'; this.b.animar(e === 'parado' ? parado : e, dt); this.s.position.y = 2.36 + Math.sin(t * 2.6 + this.raiz.position.x) * 0.07; const k = (this.vip ? 0.62 : 0.52) * (perto ? 1.14 : 1); this.s.scale.setScalar(this.s.scale.x + (k - this.s.scale.x) * Math.min(1, dt * 9)); }
  semSinal() { this.s.visible = false; }
  soltar(pai: THREE.Object3D) { this.b.soltar(pai); this.extras.forEach((m) => { m.geometry.dispose(); }); }
}

/** Meta da semana: cada visita marcada pela casa põe uma lenha. Com a última, a costela fica pronta. */
export class FogoDeChao {
  raiz = new THREE.Group(); pronta = false; private lenhas: THREE.Mesh[] = []; private chamas: THREE.Mesh[] = []; private carnes: THREE.MeshStandardMaterial[] = []; private brasa: THREE.MeshStandardMaterial; private luz: THREE.PointLight; private queda = 0; private feitos = 0; private meta = 10;
  constructor(ob: Obra) {
    const p = (g: THREE.BufferGeometry, cor: string, x: number, y: number, z: number, r: [number, number, number] = [0, 0, 0], pai: THREE.Object3D = this.raiz) => { const m = new THREE.Mesh(g, ob.mat(cor)); m.position.set(x, y, z); m.rotation.set(...r); m.castShadow = m.receiveShadow = !ob.leve; pai.add(m); return m; };
    p(new THREE.CylinderGeometry(1.95, 2.05, 0.06, 36), '#a88c68', 0, 0.02, 0); this.brasa = new THREE.MeshStandardMaterial({ color: '#4a2a1c', emissive: '#ff5a1f', emissiveIntensity: 0.4, roughness: 1 }); const br = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.1, 28), this.brasa); br.position.y = 0.07; this.raiz.add(br);
    for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; const m = p(new THREE.IcosahedronGeometry(0.27, 1), i % 3 ? '#8f8a84' : '#a39c93', Math.cos(a) * 1.52, 0.13, Math.sin(a) * 1.52); m.scale.set(1, 0.75, 1.15); m.rotation.y = a; }
    for (let i = 0; i < 12; i++) { const a = i * 2.4; const andar = Math.floor(i / 4); const m = p(new THREE.CylinderGeometry(0.1, 0.115, 1.45, 10), i % 2 ? '#6b4a33' : '#7d5a3e', Math.cos(a) * 0.3, 0.2 + andar * 0.17, Math.sin(a) * 0.3, [Math.PI / 2, 0, a]); m.visible = false; this.lenhas.push(m); }
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1, 9), new THREE.MeshBasicMaterial({ color: ['#ff7a1f', '#ffb347', '#ff5a1f'][i % 3], transparent: true, opacity: 0.86, toneMapped: false, depthWrite: false })); m.position.set(Math.cos(i * 1.05) * 0.38, 0.5, Math.sin(i * 1.05) * 0.38); this.raiz.add(m); this.chamas.push(m); }
    [[-1.42, -0.55, 0.42], [1.42, -0.55, -0.42], [0, -1.55, 0]].forEach(([x, z, inc], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(i === 2 ? 0.3 : 0.12, x === 0 ? 0 : x > 0 ? -0.5 : 0.5, -inc * 0.5); this.raiz.add(g); p(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 8), '#5b5f68', 0, 1.35, 0, [0, 0, 0], g); for (const y of [1.05, 2.25]) p(new THREE.CylinderGeometry(0.028, 0.028, 1.25, 8), '#5b5f68', 0, y, 0.02, [0, 0, Math.PI / 2], g);
      const mt = new THREE.MeshStandardMaterial({ color: '#b5574a', roughness: 0.55 }); this.carnes.push(mt); const c = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.28, 0.15, 6, 10, 1), mt); const q = c.geometry.attributes.position; for (let k = 0; k < q.count; k++) q.setX(k, q.getX(k) * (0.9 + Math.sin(q.getY(k) * 5) * 0.06)); c.geometry.computeVertexNormals(); c.position.set(0, 1.65, 0.09); c.castShadow = !ob.leve; g.add(c); for (let k = 0; k < 7; k++) p(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 7), '#ead9bd', 0, 1.13 + k * 0.17, 0.175, [0, 0, Math.PI / 2 + 0.04], g);
    });
    for (const s of [-1, 1]) { const m = p(new THREE.CylinderGeometry(0.27, 0.27, 2.0, 14), '#8a6a4c', s * 2.75, 0.3, 1.15, [Math.PI / 2, 0, s * 0.35]); m.castShadow = !ob.leve; }
    this.luz = new THREE.PointLight('#ff8a3c', 0, 11, 1.7); this.luz.position.set(0, 1.4, 0.5); this.raiz.add(this.luz);
  }
  estado(feitos: number, meta: number) { this.feitos = Math.min(feitos, meta); this.meta = Math.max(1, meta); this.pronta = feitos >= meta; const k = this.feitos / this.meta; const n = Math.round(k * this.lenhas.length); this.lenhas.forEach((m, i) => { m.visible = i < n; }); this.carnes.forEach((m) => m.color.set('#b5574a').lerp(new THREE.Color('#7c3f1f'), k)); }
  lenha() { this.queda = 1; }
  animar(t: number, dt: number, noite: boolean) {
    const k = this.feitos / this.meta; this.queda = Math.max(0, this.queda - dt * 1.6); const u = [...this.lenhas].reverse().find((m) => m.visible); if (u) { const i = this.lenhas.indexOf(u); u.position.y = 0.2 + Math.floor(i / 4) * 0.17 + this.queda ** 2 * 4; }
    this.chamas.forEach((m, i) => { const h = (0.35 + k * 1.15) * (0.8 + Math.sin(t * 9 + i * 1.9) * 0.2 + Math.sin(t * 17 + i) * 0.1); m.scale.set(0.7 + k * 0.7, h, 0.7 + k * 0.7); m.position.y = 0.18 + h / 2; m.visible = k > i / 9; m.rotation.y = t * 2 + i; }); this.brasa.emissiveIntensity = 0.3 + k * 1.3 + Math.sin(t * 5) * 0.12; this.luz.intensity = (noite ? 26 : 5) * k * (0.9 + Math.sin(t * 11) * 0.1);
  }
}
