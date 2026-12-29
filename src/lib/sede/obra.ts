/**
 * A SEDE — canteiro de obras. Junta as peças paradas por cor e formato e
 * entrega tudo em InstancedMesh: mil móveis viram poucas dezenas de desenhos.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Direção de arte num lugar só. Móvel e parede usam cor de material (madeira, tijolo, latão,
 *  tecido); as cores vivas ficam pros letreiros, anéis e telas, que é onde o olho precisa ir.
 *  Pra deixar a cidade mais viva ou mais séria, mexe aqui. */
const MATERIAL: Record<string, string> = {
  '#ff4d8d': '#a8656a', '#ff3f74': '#9c4f55', '#ff7ab0': '#c39a92', '#ff9cc4': '#cdb3a6', '#ff62d0': '#a98a8c', '#ff9ae2': '#cbb2ae', '#ff5c7e': '#a35d58', '#ff3f5f': '#9d463f', '#ff3f4f': '#99423b', '#ff6b7e': '#a8655c', '#d1264a': '#86393a', '#d1464a': '#94493f', '#ffc2d6': '#dcd8d4', '#ffd9f3': '#e6dfd6', '#fff3f8': '#eee8de',
  '#ffd04a': '#c79a45', '#ffb020': '#bd8439', '#ffc93c': '#c79c3a', '#ffdf7a': '#d8b767', '#ffcc2b': '#d9a838', '#e8950a': '#a8712b', '#ffd9a0': '#dcc09a', '#ffd98a': '#d9bd86',
  '#4fb4ff': '#5b7f9b', '#2f8fdc': '#41647f', '#a8dcff': '#b6c6cf', '#4fe0ea': '#7aa5aa', '#8fdcff': '#b9d3dc',
  '#25d0b8': '#4b8179', '#5fd0c5': '#86a39b', '#4bb8ad': '#6b8a83', '#5fe3c0': '#7ba091', '#1f6b68': '#5b4636', '#3fe08a': '#5d8f6c', '#63d17f': '#6f9669', '#3fae62': '#4a7d55', '#a6f0c4': '#b3c7b2',
  '#8f6be0': '#5a6673', '#7a55cf': '#4d5965', '#a88bf0': '#76838f', '#b48cff': '#8a8595', '#d6bfff': '#c5bec2', '#f1e6ff': '#e3ded9', '#6d4bbf': '#5b4636', '#3a1c3a': '#33302f', '#2d2440': '#2b2c33', '#3b2f55': '#30333a', '#2a2338': '#26282e', '#1d1026': '#1c1b1e', '#3b3350': '#34363e',
  '#ff8a3d': '#b06c43', '#ff9a6b': '#b98463', '#ff6b4a': '#a85a43', '#ff9a3d': '#b27946', '#c98650': '#a5764b', '#d9a066': '#b48658', '#8a5c3a': '#6f4e36', '#6e4422': '#5c4029', '#8a5a30': '#765032', '#c9694a': '#a8644c', '#b0553a': '#96543d',
  // brancos modernos: concreto claro e reboco branco, sem o bege de antes
  '#fff3e4': '#eeece8', '#fffaf0': '#f5f4f1', '#fff6ea': '#f1efeb', '#f7e3c8': '#d3b58e', '#fff': '#f7f7f5',
};
const AREIA = new THREE.Color('#cdb79a'); const LAMPADA = new THREE.Color('#ffdfae');
const guardadas = new Map<string, string>(); const LUZ_ACESA = 0.45;
export function suave(cor: string, forca = 1): string {
  const k = `${cor}${forca}`; const g = guardadas.get(k); if (g) return g;
  const c = new THREE.Color(forca === 1 ? MATERIAL[cor.toLowerCase()] || cor : cor); if (forca === LUZ_ACESA) { const r = `#${c.lerp(LAMPADA, 0.5).getHexString()}`; guardadas.set(k, r); return r; } const h = { h: 0, s: 0, l: 0 }; c.getHSL(h);
  // moderno: menos areia por cima de tudo, a cor de cada material aparece
  if (h.s > 0.12) { c.setHSL(h.h, h.s * (1 - 0.3 * forca * Math.min(1, h.s)), h.l + (0.5 - h.l) * 0.04 * forca); c.lerp(AREIA, 0.04 * forca); }
  const r = `#${c.getHexString()}`; guardadas.set(k, r); return r;
}

export interface Bloco { x0: number; x1: number; z0: number; z1: number }
/** Onde dá pra sentar (ou deitar): o meio do assento e pra onde a pessoa fica virada (0 = de frente pra câmera) */
export interface Assento { x: number; z: number; giro: number; pose: 'senta' | 'dorme' }
interface Opcoes {
  giro?: number; incl?: number; tomba?: number;
  /** quanto a peça acende (0 = nada) */
  brilho?: number;
  /** não deixa o boneco atravessar */
  solido?: boolean;
  /** quinas vivas em vez de arredondadas */
  dura?: boolean;
  liso?: boolean;
  /** vidro: transparente, sem sombra (as divisórias das salas) */
  vidro?: boolean;
}
type Forma = 'caixa' | 'macia' | 'cilindro' | 'esfera' | 'cone' | 'folha' | 'fronde';

/** Folha de palmeira: um arco de comprimento 1 ao longo de +x, dobrado em V, com as pontas dos folíolos
 *  serrilhadas. Uma geometria só pra todas as palmeiras (vira InstancedMesh, como o resto). */
function fronde(leve: boolean): THREE.BufferGeometry {
  const n = leve ? 9 : 16; const pos: number[] = []; const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const y = 0.3 * Math.sin(t * Math.PI * 0.75) - 0.5 * t * t; const w = 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08 + 0.04)), 0.65) * (i % 2 ? 1.25 : 0.85);
    const dobra = w * 0.55; pos.push(t, y + 0.012, 0, t + 0.035, y - dobra, w, t + 0.035, y - dobra, -w);
    if (i < n) { const a = i * 3; const b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a, b, a + 2, a + 2, b, b + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Copa de árvore: esfera amassada com relevo miúdo, em vez de pedra facetada */
function folhagem(det: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, det); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 17 + v.y * 11) * Math.cos(v.z * 15 - v.y * 9) * 0.045 + Math.sin(v.x * 31 + v.z * 27) * Math.sin(v.y * 29) * 0.03; v.multiplyScalar(1 + n * 2); p.setXYZ(i, v.x, v.y, v.z); }
  if (det < 2) return g; const j = mergeVertices(g.deleteAttribute('normal').deleteAttribute('uv'), 1e-3); j.computeVertexNormals(); return j;
}

export class Obra {
  blocos: Bloco[] = [];
  /** cadeira, banco, sofá e rede: tudo que é de sentar entra aqui e vira lugar que o boneco usa */
  assentos: Assento[] = [];
  private lotes = new Map<string, { forma: Forma; cor: string; brilho: number; liso: boolean; vidro: boolean; m: THREE.Matrix4[] }>();
  private mats = new Map<string, THREE.Material>();
  private geos: Record<Forma, THREE.BufferGeometry>;
  private acesos: { mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial; base: number }[] = [];

  constructor(private alvo: THREE.Object3D, readonly leve: boolean) {
    this.geos = {
      caixa: new THREE.BoxGeometry(1, 1, 1),
      macia: leve ? new THREE.BoxGeometry(1, 1, 1) : new RoundedBoxGeometry(1, 1, 1, 2, 0.055),
      cilindro: new THREE.CylinderGeometry(0.5, 0.5, 1, leve ? 12 : 22),
      esfera: leve ? new THREE.IcosahedronGeometry(0.5, 1) : new THREE.SphereGeometry(0.5, 18, 14),
      cone: new THREE.ConeGeometry(0.5, 1, leve ? 8 : 14),
      folha: folhagem(leve ? 1 : 2),
      fronde: fronde(leve),
    };
  }

  /** Material guardado por cor: bonecos e móveis dividem os mesmos */
  mat(cor: string, brilho = 0, liso = false, vivo = false): THREE.MeshStandardMaterial | THREE.MeshLambertMaterial {
    const k = `${cor}|${brilho}|${liso}|${vivo}`;
    let m = this.mats.get(k) as THREE.MeshStandardMaterial | undefined;
    if (!m) {
      const tom = suave(cor, vivo ? 0.3 : brilho > 0.5 ? LUZ_ACESA : 1); const base = { color: tom, emissive: brilho ? tom : '#000000', emissiveIntensity: brilho };
      m = (this.leve ? new THREE.MeshLambertMaterial(base) : new THREE.MeshStandardMaterial({ ...base, roughness: liso ? 0.26 : 0.78, metalness: liso ? 0.35 : 0 })) as THREE.MeshStandardMaterial;
      this.mats.set(k, m);
      if (brilho) this.acesos.push({ mat: m, base: brilho });
    }
    return m;
  }
  /** De dia as luzes apagam um pouco; de noite brilham */
  acender(f: number) { this.acesos.forEach(({ mat, base }) => { mat.emissiveIntensity = base * f; }); }

  private por(forma: Forma, cor: string, m: THREE.Matrix4, o: Opcoes) {
    const k = `${forma}|${cor}|${o.brilho || 0}|${!!o.liso}|${!!o.vidro}`;
    let l = this.lotes.get(k);
    if (!l) { l = { forma, cor, brilho: o.brilho || 0, liso: !!o.liso, vidro: !!o.vidro, m: [] }; this.lotes.set(k, l); }
    l.m.push(m);
  }
  private matriz(x: number, y: number, z: number, w: number, h: number, d: number, o: Opcoes) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.incl || 0, o.giro || 0, o.tomba || 0, 'YXZ'));
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d));
  }
  /** Marca um lugar de sentar (ou de deitar, na rede) */
  sentavel(x: number, z: number, giro: number, pose: Assento['pose'] = 'senta') { this.assentos.push({ x, z, giro, pose }); }
  bloquear(x: number, z: number, w: number, d: number) { this.blocos.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }

  /** Caixa. `y` é a BASE da peça. */
  cx(cor: string, x: number, y: number, z: number, w: number, h: number, d: number, o: Opcoes = {}) {
    this.por(o.dura || Math.min(w, h, d) < 0.09 ? 'caixa' : 'macia', cor, this.matriz(x, y + h / 2, z, w, h, d, o), o);
    if (o.solido) { const c = Math.abs(Math.cos(o.giro || 0)); const s = Math.abs(Math.sin(o.giro || 0)); this.bloquear(x, z, w * c + d * s, w * s + d * c); }
    return this;
  }
  cil(cor: string, x: number, y: number, z: number, raio: number, h: number, o: Opcoes & { deitado?: 'x' | 'z' } = {}) {
    const op = o.deitado === 'z' ? { ...o, incl: Math.PI / 2 } : o.deitado === 'x' ? { ...o, tomba: Math.PI / 2 } : o;
    this.por('cilindro', cor, this.matriz(x, o.deitado ? y : y + h / 2, z, raio * 2, h, raio * 2, op), o);
    if (o.solido) this.bloquear(x, z, raio * 2, raio * 2);
    return this;
  }
  bola(cor: string, x: number, y: number, z: number, w: number, h = w, d = w, o: Opcoes = {}) { this.por('esfera', cor, this.matriz(x, y, z, w, h, d, o), o); return this; }
  cone(cor: string, x: number, y: number, z: number, raio: number, h: number, o: Opcoes = {}) { this.por('cone', cor, this.matriz(x, y + h / 2, z, raio * 2, h, raio * 2, o), o); return this; }
  folha(cor: string, x: number, y: number, z: number, w: number, h = w, d = w, o: Opcoes = {}) { this.por('folha', cor, this.matriz(x, y, z, w, h, d, o), o); return this; }
  /** Folha de palmeira saindo de (x, y, z): `giro` pra que lado aponta, `sobe` o quanto ela levanta (negativo cai) */
  fronde(cor: string, x: number, y: number, z: number, comprimento: number, giro: number, sobe = 0) { this.por('fronde', cor, this.matriz(x, y, z, comprimento, comprimento, comprimento * 1.15, { giro, tomba: sobe }), {}); return this; }

  /** Entrega o que foi montado. Com `grupo`, a peça vai pra ele (parede que abaixa, por exemplo).
   *  `some`: em vez de abaixar com a parede, a peça some (telhado). */
  fechar(grupo: THREE.Object3D = this.alvo, some = false) {
    this.lotes.forEach((l) => {
      const mat = l.vidro ? this.vidro(l.cor) : this.mat(l.cor, l.brilho, l.liso);
      const malha = new THREE.InstancedMesh(this.geos[l.forma], l.forma === 'folha' || l.forma === 'fronde' ? this.plano(mat, l.cor) : mat, l.m.length);
      l.m.forEach((m, i) => malha.setMatrixAt(i, m));
      malha.castShadow = !this.leve && l.brilho < 0.6 && !l.vidro; malha.receiveShadow = !this.leve && !l.vidro; if (l.vidro) malha.renderOrder = 2;
      malha.computeBoundingSphere(); malha.userData.some = some;
      grupo.add(malha);
    });
    this.lotes.clear();
  }
  /** Vidro das divisórias: um material só, transparente e com um reflexo frio. Barato: sem refração. */
  private vidro(cor: string) {
    const k = `vidro|${cor}`;
    let v = this.mats.get(k) as THREE.MeshStandardMaterial | undefined;
    if (!v) { v = new THREE.MeshStandardMaterial({ color: cor, transparent: true, opacity: this.leve ? 0.32 : 0.24, roughness: 0.05, metalness: 0.25, depthWrite: false }); this.mats.set(k, v); }
    return v;
  }
  /** Folhagem: fosca, sem brilho de plástico */
  private plano(m: THREE.Material, cor: string) {
    const k = `folha|${cor}`;
    let f = this.mats.get(k) as THREE.MeshStandardMaterial | undefined;
    if (!f) { f = (m as THREE.MeshStandardMaterial).clone(); f.roughness = 0.95; f.flatShading = this.leve; f.side = THREE.DoubleSide; this.mats.set(k, f); }
    return f;
  }

  // ── peças que se repetem ───────────────────────────────────────────────────
  planta(x: number, y: number, z: number, t = 1, vaso = '#ff7ab0') {
    this.cil(vaso, x, y, z, 0.24 * t, 0.36 * t); this.cil('#4a3226', x, y + 0.33 * t, z, 0.2 * t, 0.05 * t);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.folha(i % 2 ? '#5c9455' : '#83b06a', x + Math.cos(a) * 0.17 * t, y + (0.62 + (i % 3) * 0.17) * t, z + Math.sin(a) * 0.17 * t, 0.36 * t, 0.42 * t, 0.36 * t, { giro: a }); }
  }
  arvore(x: number, z: number, t = 1, cor = '#6fa05a') {
    this.cil('#7d6450', x, 0, z, 0.13 * t, 1.5 * t, { solido: true }); this.cil('#7d6450', x + 0.16 * t, 1.15 * t, z, 0.065 * t, 0.75 * t, { tomba: -0.6 }); this.cil('#7d6450', x - 0.17 * t, 1.1 * t, z, 0.06 * t, 0.7 * t, { tomba: 0.62 });
    const claro = '#8cb66b'; const fundo = '#5a8c50'; const c: [number, number, number, number, string][] = [[0, 2.25, 0, 1.75, cor], [0.62, 2.1, 0.18, 1.2, claro], [-0.6, 2.05, 0.12, 1.25, fundo], [0.12, 2.85, -0.05, 1.25, claro], [-0.18, 2.2, 0.55, 1.05, cor], [0.25, 2.15, -0.55, 1.15, fundo]];
    c.forEach(([a, y, b, w, k], i) => this.folha(k, x + a * t, y * t, z + b * t, w * t, w * 0.86 * t, w * t, { giro: x * 1.7 + i * 1.1, tomba: i * 0.3 }));
  }
  coqueiro(x: number, z: number, t = 1) {
    // tronco curvo, com anel a cada gomo, afinando pra cima
    for (let i = 0; i < 9; i++) { const k = i / 8; const dx = Math.sin(k * 1.35) * 0.62 * t; this.cil(i % 2 ? '#a07a55' : '#8b6847', x + dx, i * 0.47 * t, z, (0.2 - k * 0.07) * t, 0.5 * t, { solido: i === 0 }); this.cil('#6f5238', x + dx, (i * 0.47 + 0.44) * t, z, (0.215 - k * 0.07) * t, 0.06 * t); }
    const tx = x + Math.sin(1.35) * 0.62 * t; const ty = 4.25 * t;
    // copa: folhas compridas em arco, umas pra cima e outras caindo, mais duas secas penduradas
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + (i % 3) * 0.17; const sobe = i % 3 === 0 ? 0.55 : i % 3 === 1 ? 0.18 : -0.08; const L = (2.0 + ((i * 7) % 5) * 0.13) * t; this.fronde(i % 2 ? '#4f8f45' : '#62a352', tx, ty, z, L, a, sobe); }
    for (const a of [0.9, 3.6]) this.fronde('#a88a52', tx, ty - 0.12 * t, z, 1.5 * t, a, -0.95);
    this.bola('#4a7a3a', tx, ty + 0.04 * t, z, 0.3 * t, 0.22 * t, 0.3 * t);
    for (let i = 0; i < 3; i++) this.bola('#6b4427', tx + Math.cos(i * 2.1) * 0.2 * t, ty - 0.14 * t, z + Math.sin(i * 2.1) * 0.2 * t, 0.26 * t);
  }
  cadeira(x: number, z: number, cor: string, giro = Math.PI) {
    const s = Math.sin(giro); const c = Math.cos(giro);
    this.cx(cor, x, 0.4, z, 0.62, 0.14, 0.6, { giro }); this.cx(cor, x - s * 0.3, 0.5, z - c * 0.3, 0.6, 0.66, 0.12, { giro });
    this.cil('#3b3350', x, 0.12, z, 0.06, 0.3); this.cil('#3b3350', x, 0.06, z, 0.26, 0.07);
    this.sentavel(x, z, giro);
  }
  /** Monitor em pé, tela virada pra quem está ao sul (+z) */
  monitor(x: number, y: number, z: number, w: number, h: number, tela: string, brilho = 0.9) {
    this.cx('#2a2338', x, y, z, 0.3, 0.06, 0.24); this.cx('#2a2338', x, y + 0.04, z - 0.02, 0.07, 0.2, 0.06); this.cx('#2a2338', x, y + 0.18, z, w, h, 0.07); this.cx(tela, x, y + 0.22, z + 0.036, w - 0.09, h - 0.09, 0.012, { brilho });
  }
  estante(x: number, z: number, w: number, cor: string) {
    this.cx(cor, x, 0.06, z, w, 2.0, 0.55, { solido: true });
    const cs = ['#ff5c7e', '#ffd04a', '#4fb4ff', '#63d17f', '#b48cff', '#fff6ea'];
    for (let p = 0; p < 3; p++) for (let i = 0; i < Math.floor(w / 0.17) - 1; i++) { if ((i * 7 + p * 5) % 9 === 0) continue; const h = 0.34 + ((i * 13 + p) % 5) * 0.03; this.cx(cs[(i * 3 + p) % 6], x - w / 2 + 0.17 + i * 0.17, 0.26 + p * 0.6, z + 0.2, 0.13, h, 0.24); }
  }

  descartar() { Object.values(this.geos).forEach((g) => g.dispose()); this.mats.forEach((m) => m.dispose()); }
}
