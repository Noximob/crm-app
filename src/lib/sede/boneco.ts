/** Os bonecos da Sede: proporção de gente (a cabeça é um sexto da altura), joelho e cotovelo. Desenho próprio. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { suave, type Obra } from './obra';
import type { Pose, Roupa, Visual } from './salas';

export type Estado = 'parado' | 'andando' | 'patinete' | 'fone' | 'pressa' | 'bracos' | 'aperto' | Pose;
/** O que o boneco faz uma vez, por cima do que já está fazendo: carinho na Nega, toca aqui, brinde, risada... */
export type Acao = 'carinho' | 'coca' | 'joga' | 'conversa' | 'ri' | 'palmas' | 'joinha' | 'toca' | 'brinda' | 'pega' | 'espreguica';

const geos = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k)!; };
export function limparGeometrias() { geos.forEach((g) => g.dispose()); geos.clear(); }

const esf = (r: number, leve: boolean) => geo(`e${r}${leve}`, () => new THREE.SphereGeometry(r, leve ? 12 : 22, leve ? 9 : 16));
const cap = (r: number, h: number, leve: boolean) => geo(`c${r}-${h}${leve}`, () => new THREE.CapsuleGeometry(r, h, leve ? 3 : 5, leve ? 9 : 14));
const cil = (a: number, b: number, h: number, leve: boolean) => geo(`l${a}-${b}-${h}${leve}`, () => new THREE.CylinderGeometry(a, b, h, leve ? 10 : 18));
const cx = (w: number, h: number, d: number) => geo(`x${w}-${h}-${d}`, () => new THREE.BoxGeometry(w, h, d));
const calota = (r: number, t: number, leve: boolean) => geo(`k${r}-${t}${leve}`, () => new THREE.SphereGeometry(r, leve ? 14 : 24, leve ? 8 : 13, 0, Math.PI * 2, 0, Math.PI * t));
const aro = (r: number, t: number, arco: number) => geo(`t${r}-${t}-${arco}`, () => new THREE.TorusGeometry(r, t, 7, 22, arco));
/** Peça torneada: [altura, raio] de baixo pra cima, com a curva suavizada */
const torno = (k: string, perfil: [number, number][], leve: boolean) => geo(`v${k}${leve}`, () => new THREE.LatheGeometry(new THREE.SplineCurve(perfil.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(leve ? 9 : 20), leve ? 12 : 22));
/** Cabeça com queixo e maçã do rosto, em vez de bola */
const cranio = (leve: boolean) => geo(`cranio${leve}`, () => { const g = new THREE.SphereGeometry(0.42, leve ? 16 : 28, leve ? 12 : 22); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.42; const b = Math.max(0, -y); p.setX(i, p.getX(i) * (1 - 0.3 * b * b)); p.setZ(i, p.getZ(i) * (1 - 0.16 * b * b) + b * 0.035 - Math.max(0, y) * 0.02); } g.computeVertexNormals(); return g; });

/** Escala da cabeça em cada eixo: o rosto e o cabelo são desenhados grandes e reduzidos juntos */
const CABECA: [number, number, number] = [0.318, 0.4, 0.365];
/** o ponto do quadril, pra o tronco girar em volta dele */
const QUADRIL = new THREE.Vector3();
const materiais = new WeakMap<Obra, THREE.Material>();
/** Um material só pra toda a gente: a cor de cada peça vai no vértice. Cada parte do corpo vira um desenho. */
const matGente = (o: Obra) => { let m = materiais.get(o); if (!m) { m = o.leve ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }); materiais.set(o, m); } return m; };

/** O material dos bonecos (e da Nega): a cor vem do vértice */
export const materialDeGente = (o: Obra) => matGente(o);

/**
 * Junta as peças numa malha só com ossos rígidos: cada peça segue o osso (o grupo) onde está, sem mistura de peso.
 * `cor(m)` dá a cor da peça; `null` deixa a peça solta (as que brilham, as molas da antena).
 * A raiz precisa estar na origem e sem escala (antes de entrar na cena). Devolve a geometria, pra descartar depois.
 */
export function pelar(raiz: THREE.Object3D, ossos: THREE.Object3D[], material: THREE.Material, cor: (m: THREE.Mesh) => THREE.Color | null, sombra: boolean, esfera: THREE.Sphere): THREE.BufferGeometry | null {
  raiz.updateMatrixWorld(true); const partes: THREE.BufferGeometry[] = []; const sai: [THREE.Object3D, THREE.Mesh][] = [];
  ossos.forEach((g, b) => {
    for (const o of g.children) {
      const m = o as THREE.Mesh; if (!m.isMesh) continue; const c = cor(m); if (!c) continue;
      const q = m.geometry.clone().applyMatrix4(m.matrixWorld); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
      const n = q.attributes.position.count; const cs = new Float32Array(n * 3); const si = new Uint16Array(n * 4); const sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { c.toArray(cs, i * 3); si[i * 4] = b; sw[i * 4] = 1; }
      q.setAttribute('color', new THREE.BufferAttribute(cs, 3)); q.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); partes.push(q); sai.push([g, m]);
    }
  });
  if (!partes.length) return null; const lista = partes.every((q) => q.index) ? partes : partes.map((q) => (q.index ? q.toNonIndexed() : q));
  const junta = mergeGeometries(lista); partes.forEach((q) => q.dispose()); if (!junta) return null; sai.forEach(([g, m]) => g.remove(m));
  const pele = new THREE.SkinnedMesh(junta, material); pele.castShadow = sombra; pele.receiveShadow = sombra; pele.boundingSphere = esfera;
  raiz.add(pele); pele.bind(new THREE.Skeleton(ossos as THREE.Bone[])); return junta;
}

export class Boneco {
  raiz = new THREE.Group();
  private corpo = new THREE.Group(); private tronco = new THREE.Group(); private cabeca = new THREE.Group();
  /** ombro, cotovelo, quadril e joelho: [esquerda, direita] */
  private om = [new THREE.Group(), new THREE.Group()]; private co = [new THREE.Group(), new THREE.Group()]; private qu = [new THREE.Group(), new THREE.Group()]; private jo = [new THREE.Group(), new THREE.Group()];
  private mao = [new THREE.Group(), new THREE.Group()]; private peito = new THREE.Group();
  private pat = new THREE.Group(); private olhos = new THREE.Group(); private cracha = new THREE.Group(); private fone = new THREE.Group(); private molas: THREE.Mesh[] = []; private peso?: THREE.Group;
  private proprias: THREE.BufferGeometry[] = [];
  private fase = Math.random() * 6; private piscar = 1 + Math.random() * 4; private pulo = 0; private aceno = 0; private trabalha = true;
  /** quanto está sentado (0 a 1) */
  private mistura = 0;
  /** a ação de agora (some quando acaba) e o jeito de ficar sentado (muda de vez em quando: perna cruzada, mão na nuca, celular) */
  private acao: { a: Acao; t: number; total: number } | null = null; private jeito = 0; private trocaJeito = 6 + Math.random() * 6;
  etiqueta?: HTMLDivElement; balao?: HTMLDivElement; private balaoT = 0;

  constructor(private obra: Obra, public visual: Visual, escala = 1) {
    this.raiz.add(this.corpo); this.corpo.add(this.tronco); this.tronco.add(this.cabeca);
    this.montar(visual);
    this.pele([this.tronco, this.cabeca, this.olhos, this.cracha, this.fone, this.pat, ...this.om, ...this.co, ...this.qu, ...this.jo]);
    this.cabeca.scale.set(...CABECA); this.mostrar(this.fone, false); this.mostrar(this.pat, false, 0.86); this.raiz.scale.setScalar(1.2 * escala);
  }

  private p(g: THREE.BufferGeometry, cor: string, x: number, y: number, z: number, pai: THREE.Object3D, o: { brilho?: number; liso?: boolean; sombra?: boolean } = {}) {
    const m = new THREE.Mesh(g, this.obra.mat(cor, o.brilho || 0, o.liso, true)); m.position.set(x, y, z); m.castShadow = !this.obra.leve && o.sombra !== false; m.receiveShadow = !this.obra.leve; m.userData.cor = o.brilho && o.brilho > 0.6 ? null : cor; pai.add(m); return m;
  }
  /**
   * O boneco inteiro num desenho só: cada peça segue o osso dela (o grupo que gira: braço, perna, cabeça),
   * sem mistura de peso entre ossos. Vinte bonecos custavam trezentos desenhos; agora custam vinte.
   */
  private pele(ossos: THREE.Object3D[]) {
    // a esfera de recorte cobre o boneco em pé, sentado e deitado, sem recalcular a cada quadro
    const g = pelar(this.raiz, ossos, matGente(this.obra), (m) => (m.userData.cor && !this.molas.includes(m) ? new THREE.Color(suave(m.userData.cor, 0.62)) : null), !this.obra.leve, new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.8));
    if (g) this.proprias.push(g);
  }
  /** Mostra ou esconde uma parte: na pele, esconder é encolher o osso (o fone, o patinete, o crachá) */
  private mostrar(g: THREE.Object3D, v: boolean, k = 1) { g.scale.setScalar(v ? k : 1e-4); g.visible = v; }
  /** Junta as peças que se mexem juntas num desenho só, com a cor no vértice (o peso da academia, que nasce depois) */
  private fundir(g: THREE.Group) {
    const ms = g.children.filter((o) => (o as THREE.Mesh).isMesh && o.userData.cor && !this.molas.includes(o as THREE.Mesh)) as THREE.Mesh[]; if (!ms.length) return; const c = new THREE.Color();
    const partes = ms.map((m) => { m.updateMatrix(); const q = m.geometry.clone().applyMatrix4(m.matrix); q.deleteAttribute('uv'); c.set(suave(m.userData.cor, 0.62)); const n = q.attributes.position.count; const v = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(v, i * 3); q.setAttribute('color', new THREE.BufferAttribute(v, 3)); return q; });
    const junta = mergeGeometries(partes); partes.forEach((q) => q.dispose()); if (!junta) return; const n = new THREE.Mesh(junta, matGente(this.obra)); n.castShadow = ms.some((m) => m.castShadow); n.receiveShadow = !this.obra.leve; this.proprias.push(junta); g.remove(...ms); g.add(n);
  }

  private montar(v: Visual) {
    const L = this.obra.leve; const t = this.tronco; const c = this.cabeca; const roupa: Roupa = v.roupa || 'camiseta'; const terno = roupa === 'terno' || roupa === 'smoking'; const vestido = roupa === 'vestido';
    // a camiseta de sempre segue como era (camisa escura ou branca = jeito social); as roupas compradas mandam no resto
    const antigo = roupa === 'camiseta' && (v.camisa === '#2d2a45' || v.camisa === '#fff6ea' || !!v.calca);
    const social = antigo || roupa === 'social' || terno || roupa === 'moletom' || roupa === 'jaqueta'; const pe = antigo || roupa === 'social' || terno || roupa === 'jaqueta';
    const corTronco = roupa === 'smoking' ? '#17181d' : terno ? '#2b3142' : roupa === 'nox' ? '#1d1d22' : roupa === 'jaqueta' ? '#5a3422' : v.camisa; const calca = vestido ? v.pele : roupa === 'smoking' ? '#17181d' : terno ? '#2b3142' : roupa === 'regata' ? '#d9c39a' : v.calca || '#3f4759'; const quadril = vestido ? v.camisa : calca;
    const paleto = terno || (roupa === 'camiseta' && new THREE.Color(v.camisa).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l < 0.32); const sapato = pe ? '#4a352a' : vestido ? '#9a5a44' : '#efeae0';
    // tronco: camisa por cima da calça, cinto, pescoço e gola
    this.p(torno('quadril', [[0.8, 0.09], [0.84, 0.15], [0.91, 0.176], [0.99, 0.164]], L), quadril, 0, 0, 0, t).scale.z = 0.72;
    this.p(torno('camisa', [[0.895, 0.186], [0.94, 0.187], [1.05, 0.172], [1.16, 0.17], [1.28, 0.188], [1.375, 0.189], [1.435, 0.152], [1.468, 0.09], [1.485, 0.066]], L), corTronco, 0, 0, 0, t).scale.z = 0.68;
    this.p(cil(0.054, 0.062, 0.13, L), v.pele, 0, 1.5, 0.004, t); const gola = this.p(aro(0.066, 0.014, Math.PI * 2), terno ? '#f5f5f2' : corTronco, 0, 1.478, 0.006, t, { sombra: false }); gola.rotation.x = Math.PI / 2 + 0.16;
    if (paleto) for (const s of [-1, 1]) { const l = this.p(cx(0.05, 0.2, 0.012), '#1f2638', s * 0.038, 1.36, 0.121, t, { sombra: false }); l.rotation.set(-0.2, 0, s * 0.24); }
    // crachá: só quem trabalha na casa
    for (const s of [-1, 1]) this.p(cx(0.013, 0.26, 0.008), '#e0a93a', s * 0.034, 1.335, 0.127, this.cracha, { sombra: false }).rotation.set(-0.1, 0, s * 0.24); this.p(cx(0.078, 0.108, 0.01), '#fffaf0', 0, 1.155, 0.126, this.cracha, { sombra: false }); this.p(cx(0.078, 0.028, 0.014), '#c4506c', 0, 1.196, 0.126, this.cracha, { sombra: false }); t.add(this.cracha);
    this.vestir(roupa, v, t, L);
    this.peito.scale.set(0.62, 1, 0.5); this.peito.position.y = 0.2; t.add(this.peito);

    // cabeça (desenhada com raio 0,42 e reduzida inteira)
    c.position.y = 1.535; const cab = this.p(cranio(L), v.pele, 0, 0.34, 0, c); cab.scale.set(1, 0.97, 0.98); const fio = v.corte === 5 ? '#4a3a33' : v.cabelo; const labio = new THREE.Color(v.pele).lerp(new THREE.Color('#9c3f42'), 0.42).getStyle(); const sombra = new THREE.Color(v.pele).multiplyScalar(0.86).getStyle();
    this.olhos.position.y = 0.36; c.add(this.olhos);
    for (const s of [-1, 1]) {
      this.p(esf(0.085, L), sombra, s * 0.41, 0.31, -0.02, c).scale.set(0.42, 1, 0.75);
      this.p(esf(0.06, L), '#f6f1ea', s * 0.15, 0, 0.36, this.olhos, { sombra: false }).scale.set(1.15, 0.78, 0.5); this.p(esf(0.041, L), '#4a3324', s * 0.147, 0, 0.381, this.olhos, { sombra: false }).scale.set(1, 1, 0.5); this.p(esf(0.023, L), '#120d10', s * 0.147, 0, 0.395, this.olhos, { sombra: false }).scale.set(1, 1, 0.5); this.p(esf(0.009, L), '#ffffff', s * 0.147 + 0.014, 0.015, 0.404, this.olhos, { sombra: false });
      const pal = this.p(cx(0.15, 0.022, 0.05), sombra, s * 0.15, 0.405, 0.363, c, { sombra: false }); pal.rotation.set(-0.35, s * 0.34, s * -0.06); const sob = this.p(cx(0.15, 0.026, 0.02), fio, s * 0.155, 0.468, 0.372, c, { sombra: false }); sob.rotation.set(-0.25, s * 0.36, s * -0.1);
    }
    const nariz = this.p(esf(0.05, L), v.pele, 0, 0.275, 0.408, c, { sombra: false }); nariz.scale.set(0.95, 0.85, 0.95); this.p(cap(0.028, 0.12, L), v.pele, 0, 0.335, 0.392, c, { sombra: false }).rotation.x = -0.16;
    const boca = this.p(aro(0.12, 0.017, 1.35), labio, 0, 0.272, 0.366, c, { sombra: false }); boca.rotation.set(0.14, 0, -Math.PI / 2 - 0.675); boca.scale.z = 1.3;
    this.cabelo(v, c, L); this.extra(v, c, L);
    // headset: aparece quando está ligando
    const alto = v.extra === 'capacete' ? 0.5 : 0.455; if (v.extra !== 'capacete') this.p(aro(alto, 0.026, Math.PI), '#23252d', 0, 0.34, -0.01, this.fone, { sombra: false });
    for (const s of [-1, 1]) this.p(cil(0.1, 0.1, 0.08, L), '#23252d', s * 0.44, 0.32, 0, this.fone, { sombra: false }).rotation.z = Math.PI / 2;
    this.p(cx(0.018, 0.018, 0.3), '#23252d', -0.36, 0.21, 0.2, this.fone, { sombra: false }).rotation.set(0.42, 0.7, 0); this.p(esf(0.034, L), '#23252d', -0.235, 0.15, 0.345, this.fone, { sombra: false }); c.add(this.fone);

    // braços e pernas, com junta
    [0, 1].forEach((i) => {
      const s = i ? 1 : -1; const [o, k, q, j, m] = [this.om[i], this.co[i], this.qu[i], this.jo[i], this.mao[i]];
      o.position.set(s * 0.192, 1.392, 0); t.add(o); const manga = roupa === 'regata' ? v.pele : corTronco; this.p(esf(0.066, L), manga, -s * 0.014, -0.012, 0, o).scale.set(1, 0.92, 0.95); this.p(cil(0.06, 0.054, 0.23, L), manga, 0, -0.13, 0, o);
      k.position.y = -0.265; o.add(k); this.p(esf(0.05, L), social ? corTronco : v.pele, 0, 0, 0, k); this.p(cil(social ? 0.052 : 0.046, social ? 0.043 : 0.034, 0.22, L), social ? corTronco : v.pele, 0, -0.115, 0, k);
      const palma = this.p(esf(0.05, L), v.pele, 0, -0.275, 0.004, k); palma.scale.set(0.62, 1.12, 0.86); this.p(cap(0.014, 0.035, L), v.pele, -s * 0.022, -0.262, 0.035, k, { sombra: false }).rotation.x = -0.5;
      m.scale.setScalar(0.84); m.position.y = -0.275 + 0.43 * 0.84; k.add(m);
      q.position.set(s * 0.09, 0.9, 0); this.corpo.add(q); this.p(cil(0.094, 0.07, 0.42, L), calca, 0, -0.2, 0, q); this.p(esf(0.071, L), calca, 0, -0.41, 0, q);
      j.position.y = -0.41; q.add(j); this.p(cil(0.069, 0.056, 0.39, L), calca, 0, -0.195, 0, j);
      const pe = this.p(esf(0.075, L), sapato, 0, -0.44, 0.052, j); pe.scale.set(0.76, 0.62, 1.75); this.p(cx(0.105, 0.026, 0.25), pe ? '#2b1f1a' : '#d8d2c6', 0, -0.476, 0.052, j, { sombra: false });
    });

    // patinete: aparece quando corre
    const P = this.pat; P.scale.setScalar(0.86); this.p(cx(0.3, 0.06, 1.1), '#2b2e38', 0, 0.14, 0.05, P); this.p(cx(0.2, 0.02, 0.86), v.patinete || '#c4506c', 0, 0.18, 0, P, { brilho: v.patinete === '#ffd04a' ? 0.9 : 0, sombra: false });
    this.p(cil(0.026, 0.026, 1.12, L), '#d4d7de', 0, 0.7, 0.55, P).rotation.x = -0.14; this.p(cil(0.028, 0.028, 0.6, L), '#2b2e38', 0, 1.24, 0.47, P).rotation.z = Math.PI / 2;
    for (const z of [-0.45, 0.58]) this.p(cil(0.11, 0.11, 0.06, L), '#1c1d24', 0, 0.11, z, P).rotation.z = Math.PI / 2; this.p(esf(0.045, L), '#fff3c0', 0, 1.1, 0.56, P, { brilho: 2, sombra: false }); P.visible = false; this.raiz.add(P);
  }

  /** As peças de cada roupa. Vão pro mesmo desenho do tronco (cor no vértice): roupa nova não custa desenho a mais. */
  private vestir(r: Roupa, v: Visual, t: THREE.Group, L: boolean) {
    const escuro = new THREE.Color(r === 'terno' ? '#2b3142' : v.camisa).multiplyScalar(0.72).getStyle(); const claro = new THREE.Color(v.camisa).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l > 0.6;
    const gravata = (cor: string) => { this.p(cx(0.046, 0.036, 0.018), cor, 0, 1.425, 0.122, t, { sombra: false }); const g = this.p(cx(0.036, 0.2, 0.012), cor, 0, 1.3, 0.13, t, { sombra: false }); g.rotation.x = -0.06; };
    if (r === 'polo') {
      for (const s of [-1, 1]) { const g = this.p(cx(0.075, 0.012, 0.05), v.camisa, s * 0.046, 1.468, 0.07, t, { sombra: false }); g.rotation.set(0.55, 0, s * 0.32); }
      this.p(cx(0.032, 0.1, 0.01), escuro, 0, 1.4, 0.128, t, { sombra: false }); for (const y of [1.37, 1.42]) this.p(esf(0.008, L), '#f5f5f2', 0, y, 0.134, t, { sombra: false });
    }
    if (r === 'florida') { const cores = ['#fff6ea', '#ffd04a', '#ff7aa8', '#7fd1c7']; for (let k = 0; k < 14; k++) { const a = k * 2.39 + 0.3; const y = 0.98 + (k % 6) * 0.075; this.p(esf(0.026, L), cores[k % 4], Math.sin(a) * 0.178, y, Math.cos(a) * 0.178 * 0.68, t, { sombra: false }).scale.set(1, 1, 0.45); } }
    if (r === 'moletom') {
      this.p(esf(0.11, L), v.camisa, 0, 1.44, -0.105, t).scale.set(1.55, 0.72, 0.85);
      this.p(cx(0.21, 0.09, 0.02), escuro, 0, 0.99, 0.122, t, { sombra: false }); for (const s of [-1, 1]) this.p(cx(0.008, 0.1, 0.008), '#f5f5f2', s * 0.03, 1.38, 0.13, t, { sombra: false });
    }
    if (r === 'vestido') { this.p(torno('saia', [[0.5, 0.275], [0.58, 0.262], [0.72, 0.225], [0.86, 0.19], [0.96, 0.176]], L), v.camisa, 0, 0, 0, t).scale.z = 0.78; this.p(cx(0.3, 0.025, 0.2), escuro, 0, 0.94, 0, t, { sombra: false }); }
    if (r === 'social') { for (const s of [-1, 1]) { const g = this.p(cx(0.06, 0.012, 0.045), v.camisa, s * 0.04, 1.47, 0.075, t, { sombra: false }); g.rotation.set(0.6, 0, s * 0.42); } gravata(claro ? '#3a3f5c' : '#e2b23e'); }
    if (r === 'terno') { this.p(cx(0.1, 0.17, 0.01), '#f5f5f2', 0, 1.37, 0.121, t, { sombra: false }); gravata(v.camisa); for (const y of [1.06, 1.14]) this.p(esf(0.011, L), '#1a1d27', 0.02, y, 0.128, t, { sombra: false }); }
    if (r === 'smoking') { // camisa branca, lapela de cetim e gravata-borboleta
      this.p(cx(0.11, 0.2, 0.01), '#f7f7f5', 0, 1.35, 0.121, t, { sombra: false }); for (const s of [-1, 1]) { const l = this.p(cx(0.045, 0.22, 0.012), '#0c0c10', s * 0.045, 1.33, 0.126, t, { sombra: false }); l.rotation.z = s * 0.22; this.p(cx(0.05, 0.034, 0.016), '#0c0c10', s * 0.026, 1.442, 0.13, t, { sombra: false }).rotation.z = s * 0.35; }
      this.p(esf(0.014, L), '#0c0c10', 0, 1.442, 0.134, t, { sombra: false }); for (const y of [1.3, 1.36]) this.p(esf(0.008, L), '#d9b44a', 0, y, 0.131, t, { sombra: false });
    }
    if (r === 'nox') { // a camisa da casa: preta, gola e marca em rosa
      for (const s of [-1, 1]) { const g = this.p(cx(0.075, 0.012, 0.05), '#ff1e56', s * 0.046, 1.468, 0.07, t, { sombra: false }); g.rotation.set(0.55, 0, s * 0.32); }
      this.p(cx(0.07, 0.04, 0.012), '#ff1e56', 0.075, 1.36, 0.124, t, { sombra: false }); this.p(cx(0.05, 0.01, 0.013), '#fff6ea', 0.075, 1.36, 0.128, t, { sombra: false });
      this.p(cx(0.3, 0.035, 0.01), '#ff1e56', 0, 1.18, -0.123, t, { sombra: false });
    }
    if (r === 'time') { // listras e o 10 nas costas
      for (const y of [1.0, 1.12, 1.24]) this.p(cx(0.312, 0.045, 0.222), '#f5f5f2', 0, y, 0, t, { sombra: false });
      this.p(cx(0.024, 0.13, 0.01), '#f5f5f2', -0.045, 1.27, -0.127, t, { sombra: false }); const zero = this.p(aro(0.045, 0.012, Math.PI * 2), '#f5f5f2', 0.04, 1.27, -0.127, t, { sombra: false }); zero.scale.set(0.8, 1.3, 1);
    }
    if (r === 'regata') { for (let k = 0; k < 3; k++) { const o = this.p(aro(0.045, 0.008, Math.PI), '#fff6ea', -0.06 + k * 0.06, 1.12 + (k % 2) * 0.03, 0.124, t, { sombra: false }); o.rotation.z = Math.PI; } }
    if (r === 'jaqueta') { // zíper, gola e bolso
      this.p(cx(0.012, 0.44, 0.01), '#c9ced6', 0, 1.2, 0.126, t, { sombra: false }); for (const s of [-1, 1]) { const g = this.p(cx(0.07, 0.05, 0.03), '#3e2418', s * 0.05, 1.45, 0.08, t, { sombra: false }); g.rotation.set(0.5, 0, s * 0.3); this.p(cx(0.07, 0.012, 0.012), '#3e2418', s * 0.085, 1.08, 0.124, t, { sombra: false }); }
    }
    if (r === 'capa') { // a capa vermelha pendurada nos ombros, por cima da camisa
      const c = this.p(cx(0.44, 0.86, 0.022), '#c62f3c', 0, 0.98, -0.175, t); c.rotation.x = 0.13; this.p(cx(0.46, 0.05, 0.05), '#a3232f', 0, 1.42, -0.15, t, { sombra: false });
      for (const s of [-1, 1]) this.p(esf(0.022, L), '#e2b23e', s * 0.08, 1.45, 0.1, t, { sombra: false });
    }
  }

  private cabelo(v: Visual, c: THREE.Group, L: boolean) {
    if (v.corte === 5 || v.extra === 'capacete') { if (v.extra === 'capacete' && v.corte === 1) this.p(cap(0.3, 0.3, L), v.cabelo, 0, 0.16, -0.18, c).scale.set(1.15, 1, 0.62); return; }
    const k = v.cabelo; const chapeu = v.extra === 'bone' || v.extra === 'palha' || v.extra === 'cartola'; // de chapéu, o cabelo de cima não fura a aba
    const topo = this.p(calota(0.452, v.corte === 3 ? 0.4 : 0.5, L), k, 0, 0.36, -0.035, c); topo.rotation.x = -0.36;
    if (v.corte === 0) { if (!chapeu) for (let i = 0; i < 5; i++) this.p(esf(0.15, L), k, -0.22 + i * 0.11, 0.725 + Math.sin(i * 1.3) * 0.02, 0.15 - Math.abs(i - 1.5) * 0.02, c, { sombra: false }).scale.set(1.1, 0.42, 1.25); for (const s of [-1, 1]) this.p(cx(0.035, 0.17, 0.12), k, s * 0.402, 0.38, 0.06, c, { sombra: false }); }
    if (v.corte === 1) { this.p(cap(0.33, 0.34, L), k, 0, 0.14, -0.17, c).scale.set(1.18, 1, 0.66); for (const s of [-1, 1]) this.p(cap(0.09, 0.32, L), k, s * 0.39, 0.13, 0.07, c); }
    if (v.corte === 2) { if (!chapeu) this.p(esf(0.19, L), k, 0, 0.8, -0.2, c); this.p(aro(0.11, 0.028, Math.PI * 2), '#3b2f2a', 0, 0.69, -0.15, c, { sombra: false }).rotation.x = 1.2; this.p(esf(0.17, L), k, -0.16, 0.66, 0.25, c, { sombra: false }).scale.set(1.35, 0.5, 0.7); }
    if (v.corte === 4) for (let i = 0; i < 15; i++) { const a = i * 2.4; const h = i / 15; if (chapeu && h > 0.42) continue; const r = 0.42 * Math.sqrt(1 - h * h * 0.8); this.p(esf(0.15, L), k, Math.cos(a) * r, 0.42 + h * 0.36, Math.sin(a) * r * 0.92 - 0.05 - (Math.sin(a) > 0.5 && h < 0.4 ? 0.12 : 0), c, { sombra: false }); }
  }
  private extra(v: Visual, c: THREE.Group, L: boolean) {
    if (v.extra === 'capacete') { this.p(calota(0.5, 0.5, L), '#ffc214', 0, 0.42, -0.01, c).scale.y = 0.94; this.p(cil(0.58, 0.58, 0.05, L), '#ffc214', 0, 0.425, 0.06, c); for (const s of [-0.13, 0, 0.13]) { if (s) continue; const f = this.p(aro(0.5, 0.034, Math.PI), '#ffd24d', s, 0.42, -0.01, c, { sombra: false }); f.rotation.y = Math.PI / 2; f.scale.set(1, 0.94, 1); } this.p(cil(0.075, 0.075, 0.02, L), '#c4506c', 0, 0.62, 0.41, c, { sombra: false }).rotation.x = 1.0; }
    if (v.extra === 'bone') { this.p(calota(0.475, 0.5, L), '#b8443f', 0, 0.39, -0.02, c).scale.y = 0.88; this.p(cil(0.3, 0.3, 0.035, L), '#9c3632', 0, 0.43, 0.42, c).scale.set(1, 1, 0.95); this.p(esf(0.035, L), '#9c3632', 0, 0.805, -0.02, c, { sombra: false }); }
    if (v.extra === 'oculos') { for (const s of [-1, 1]) { this.p(aro(0.11, 0.016, Math.PI * 2), '#26221f', s * 0.155, 0.355, 0.41, c, { sombra: false }); this.p(cx(0.015, 0.018, 0.4), '#26221f', s * 0.36, 0.37, 0.2, c, { sombra: false }).rotation.y = s * 0.26; } this.p(cx(0.09, 0.016, 0.02), '#26221f', 0, 0.365, 0.428, c, { sombra: false }); }
    if (v.extra === 'barba') { this.p(calota(0.428, 0.4, L), v.corte === 5 ? '#4a3a33' : v.cabelo, 0, 0.29, 0.03, c, { sombra: false }).rotation.x = Math.PI - 0.5; this.p(esf(0.075, L), '#a05a58', 0, 0.165, 0.405, c, { sombra: false }).scale.set(1.1, 0.3, 0.35); }
    if (v.extra === 'palha') { this.p(cil(0.72, 0.72, 0.035, L), '#e3c27f', 0, 0.55, -0.02, c).rotation.x = -0.12; this.p(calota(0.44, 0.5, L), '#e3c27f', 0, 0.55, -0.04, c).scale.y = 0.8; this.p(cil(0.45, 0.45, 0.08, L), '#a5483f', 0, 0.61, -0.04, c, { sombra: false }); }
    if (v.extra === 'cartola') { this.p(cil(0.56, 0.56, 0.045, L), '#26242e', 0, 0.62, -0.03, c); this.p(cil(0.4, 0.36, 0.5, L), '#26242e', 0, 0.87, -0.03, c); this.p(cil(0.375, 0.37, 0.1, L), '#a5483f', 0, 0.7, -0.03, c, { sombra: false }); }
    if (v.extra === 'antena') { this.p(aro(0.47, 0.03, Math.PI), '#2f9d8c', 0, 0.36, -0.03, c, { sombra: false }); for (const s of [-1, 1]) { const m = this.p(cil(0.018, 0.018, 0.4, L), '#2a2338', s * 0.2, 0.96, -0.03, c, { sombra: false }); this.molas.push(m); this.p(esf(0.1, L), '#d0567a', 0, 0.24, 0, m, { brilho: 0.7, sombra: false }); } }
    if (v.extra === 'coroa') { this.p(cil(0.3, 0.27, 0.12, L), '#e2b23e', 0, 0.78, -0.02, c); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; this.p(geo('cor', () => new THREE.ConeGeometry(0.07, 0.18, 5)), '#e2b23e', Math.cos(a) * 0.27, 0.91, Math.sin(a) * 0.27 - 0.02, c, { sombra: false }); } }
  }

  semCracha() { this.trabalha = false; this.mostrar(this.cracha, false); }
  /** O que tá na mão direita: a cerveja da churrasqueira ou o cigarro lá fora */
  segura: 'cerveja' | 'cigarro' | null = null; private item: THREE.Group | null = null; private ponta: THREE.Object3D | null = null; private gole = 2.5;
  segurar(c: 'cerveja' | 'cigarro' | null) {
    if (this.item) { this.mao[1].remove(this.item); this.item.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); this.item = null; this.ponta = null; }
    this.segura = c; if (!c) return; const g = new THREE.Group(); const L = this.obra.leve;
    if (c === 'cerveja') { // long neck, rótulo claro e a tampinha
      this.p(cil(0.034, 0.034, 0.13, L), '#6b3a14', 0, -0.47, 0.07, g, { liso: true }); this.p(cil(0.0345, 0.0345, 0.05, L), '#efe2c2', 0, -0.47, 0.07, g, { sombra: false });
      this.p(cil(0.014, 0.03, 0.05, L), '#6b3a14', 0, -0.385, 0.07, g, { liso: true }); this.p(cil(0.014, 0.014, 0.04, L), '#6b3a14', 0, -0.345, 0.07, g, { liso: true }); this.p(cil(0.016, 0.016, 0.012, L), '#d9b44a', 0, -0.322, 0.07, g, { sombra: false });
    } else { // cigarro entre os dedos, com a ponta acesa
      // um pouco maior que o de verdade, senão some visto de cima
      const k = new THREE.Group(); k.position.set(0.01, -0.5, 0.12); k.rotation.x = Math.PI / 2 - 0.25; g.add(k);
      this.p(cil(0.016, 0.016, 0.1, L), '#f6f3ec', 0, 0.016, 0, k, { sombra: false }); this.p(cil(0.017, 0.017, 0.04, L), '#d98a3c', 0, -0.052, 0, k, { sombra: false });
      const brasa = this.p(cil(0.0165, 0.0165, 0.014, L), '#ff5a1f', 0, 0.072, 0, k, { brilho: 2.4, sombra: false }); this.ponta = brasa;
    }
    this.mao[1].add(g); this.item = g; this.gole = 1.5;
  }
  /** Tá levando a mão na boca agora (gole ou tragada) */
  tragando() { return !!this.segura && this.gole < 0; }
  /** Onde fica a ponta acesa do cigarro (ou a boca da garrafa), no mundo */
  pontaDoItem(v: THREE.Vector3) { (this.ponta || this.item || this.mao[1]).getWorldPosition(v); return v; }
  /** mão esquerda, mão direita e peito: onde se penduram copo, pasta, gravata */
  maos(): [THREE.Group, THREE.Group, THREE.Group] { return [this.mao[0], this.mao[1], this.peito]; }
  cabecudo(v: boolean) { const k = v ? 2.1 : 1; this.cabeca.scale.set(CABECA[0] * k, CABECA[1] * k, CABECA[2] * k); }
  pular(t = 2) { this.pulo = t; }
  /** Faz uma ação por `t` segundos (o braço, a perna e o corpo seguem a ação; andar cancela) */
  fazer(a: Acao, t = 1.6) { this.acao = { a, t, total: t }; }
  /** O que está fazendo agora e quanto já foi (0 a 1) */
  get fazendo(): { a: Acao; p: number } | null { return this.acao ? { a: this.acao.a, p: 1 - this.acao.t / this.acao.total } : null; }
  acenar(t = 1.6) { this.aceno = Math.max(this.aceno, t); }
  falar(texto: string, t = 3.4) { if (this.balao) { this.balao.textContent = texto; this.balao.classList.add('on'); this.balaoT = t; } }

  /** Quanto o boneco anda num ciclo inteiro de passos (dois passos): perna × abertura da passada */
  private ciclo(corre: boolean) { return 4 * 0.886 * this.raiz.scale.y * Math.sin(corre ? 0.78 : 0.6); }
  /** `vel`: metros por segundo de verdade. Com ela, a perna acompanha o chão e o pé não escorrega. */
  animar(e: Estado, dt: number, sem = false, vel?: number) {
    const corre = e === 'corre'; const anda = e === 'andando' || corre; const pat = e === 'patinete'; const senta = e === 'senta' || e === 'liga';
    this.fase += anda && vel !== undefined ? (dt * vel * Math.PI * 2) / this.ciclo(corre) : dt * (corre ? 12 : anda ? 9.4 : pat ? 3 : e === 'danca' ? 6.4 : 2.1); const f = this.fase; const s = Math.sin(f); const cs = Math.cos(f);
    this.mistura += ((senta ? 1 : 0) - this.mistura) * Math.min(1, dt * 7); const m = this.mistura; if (this.pat.visible !== pat) this.mostrar(this.pat, pat, 0.86); const fone = e === 'liga' && this.trabalha; if (this.fone.visible !== fone) this.mostrar(this.fone, fone);
    if (e === 'peso' && !this.peso) { const g = new THREE.Group(); const b = this.p(cil(0.018, 0.018, 1.1, this.obra.leve), '#c9ced8', 0, 0, 0, g); b.rotation.z = Math.PI / 2; for (const q of [-0.48, -0.41, 0.41, 0.48]) this.p(cil(0.15, 0.15, 0.05, this.obra.leve), '#30333d', q, 0, 0, g).rotation.z = Math.PI / 2; this.fundir(g); this.peso = g; this.tronco.add(g); }
    const q = (Math.sin(f * 1.1) + 1) / 2; if (this.peso) { this.peso.visible = e === 'peso'; this.peso.position.set(0, 1.42 + q * 0.5, 0.2 - q * 0.12); }

    // [ombro x, ombro y, ombro z, cotovelo] de cada braço; z positivo abre o braço
    let bE = [0.03 + s * 0.02, 0, 0.09, -0.16]; let bD = [0.03 - s * 0.02, 0, 0.09, -0.16]; let pE = [0, 0.02]; let pD = [0, 0.02];
    if (anda) { const a = corre ? 0.75 : 0.56; bE = [s * a, 0, 0.1, corre ? -1.5 : -0.32 - Math.max(0, -s) * 0.3]; bD = [-s * a, 0, 0.1, corre ? -1.5 : -0.32 - Math.max(0, s) * 0.3]; const h = corre ? 0.78 : 0.6; const j = corre ? 1.35 : 0.92; pE = [-s * h - 0.05, 0.12 + Math.max(0, cs) * j]; pD = [s * h - 0.05, 0.12 + Math.max(0, -cs) * j]; }
    if (pat) { bE = [-0.82, 0, 0.02, -0.5]; bD = [-0.82, 0, 0.02, -0.5]; pE = [-0.3, 0.42]; pD = [0.12, 0.2]; }
    if (e === 'senta') { bE = [-0.52 + Math.sin(f * 5) * 0.03, 0.12, 0.06, -1.06]; bD = [-0.52 + Math.cos(f * 5) * 0.03, 0.12, 0.06, -1.06]; }
    if (e === 'liga') { bE = [-0.52 + Math.sin(f * 4) * 0.03, 0.12, 0.06, -1.06]; bD = [-0.62 + Math.sin(f * 1.4) * 0.2, 0, 0.28 + Math.sin(f * 0.9) * 0.14, -1.35 + Math.sin(f * 1.9) * 0.28]; }
    if (e === 'fone') { bD = [-0.95, 0, 0.42, -2.32]; } if (e === 'pressa') { bE = [-0.7, 0.75, 0.05, -1.5 + Math.sin(f * 2) * 0.04]; bD = [0.02, 0, 0.12, -0.3]; } if (e === 'bracos') { bE = [-0.62, 0.95, 0.12, -1.62]; bD = [-0.7, 0.95, 0.12, -1.55]; } if (e === 'aperto') bD = [-0.72 + Math.sin(f * 11) * 0.1, 0.12, 0, -0.62];
    if (e === 'peso') { bE = [-0.5 - q * 2.0, 0, 0.32, -2.05 + q * 1.75]; bD = [...bE]; pE = [-0.05, 0.08]; pD = [-0.05, 0.08]; }
    if (e === 'danca') { bE = [-1.5 + s * 0.5, 0, 0.35, -1.5 + s * 0.35]; bD = [-1.5 - s * 0.5, 0, 0.35, -1.5 - s * 0.35]; pE = [-0.12 - Math.max(0, s) * 0.25, 0.2 + Math.max(0, s) * 0.5]; pD = [-0.12 - Math.max(0, -s) * 0.25, 0.2 + Math.max(0, -s) * 0.5]; }
    // com alguma coisa na mão: de vez em quando leva na boca (um gole, uma tragada)
    if (this.segura && !anda && !pat && e !== 'dorme') { this.gole -= dt; if (this.gole < -1.25) this.gole = 3.5 + Math.random() * 3; bD = this.gole < 0 ? [-1.25, 0.42, 0.1, -2.15] : e === 'senta' ? bD : [-0.32, 0.12, 0.08, -1.05]; }
    if (this.aceno > 0) { this.aceno -= dt; bD = [0, 0, 2.35, -0.35]; this.co[1].rotation.z = Math.sin(f * 7) * 0.45; } else this.co[1].rotation.z *= 0.85;
    let salto = 0; if (this.pulo > 0) { this.pulo = Math.max(0, this.pulo - dt); bE = [0, 0, 2.7, -0.15]; bD = [0, 0, 2.7, -0.15]; salto = Math.abs(Math.sin(this.pulo * 8)) * 0.42; pE = [-0.2, 0.3]; pD = [-0.2, 0.3]; }
    if (senta) { pE = [-1.5, 1.46]; pD = [-1.5, 1.46]; }
    // sentado muito tempo, muda o jeito: perna cruzada, mão na nuca encostado, olhando o celular
    if (e === 'senta' && !this.acao && !this.segura) { this.trocaJeito -= dt; if (this.trocaJeito < 0) { this.jeito = Math.floor(Math.random() * 4); this.trocaJeito = 7 + Math.random() * 8; }
      if (this.jeito === 1) { pD = [-1.62, 1.2]; this.qu[1].rotation.z += ((-0.34) - this.qu[1].rotation.z) * Math.min(1, dt * 6); }
      if (this.jeito === 2) { bE = [-2.6, 0.5, 0.75, -2.3]; bD = [-2.6, 0.5, 0.75, -2.3]; }
      if (this.jeito === 3) { bE = [-0.85, 0.55, 0.08, -1.55]; bD = [-0.85, 0.55, 0.08, -1.55]; } } else if (this.jeito === 1) this.qu[1].rotation.z *= 0.8;
    if (e !== 'senta') { this.qu[1].rotation.z *= 0.85; }
    // a ação de agora
    let agacha = 0; let curva = 0; let inclina = 0; let gira = 0; let olha = 0; let ri = 0; const A = this.acao;
    if (A) { A.t -= dt; const p = 1 - A.t / A.total; const fim = Math.min(1, A.t * 4, p * 6); const tt = A.total - A.t;
      if (A.a === 'carinho') { curva = fim; inclina = 0.5 * fim; olha = 0.3; bD = [-0.95 + Math.sin(tt * 6.5) * 0.14, 0.1, 0.12, -0.25 + Math.sin(tt * 6.5 + 1) * 0.12]; bE = [-0.15, 0.05, 0.16, -0.35]; }
      if (A.a === 'coca') { agacha = fim; inclina = 0.8 * fim; olha = 0.3; bE = [-0.3 + Math.sin(tt * 15) * 0.16, 0.14, 0.1, -0.25]; bD = [-0.3 + Math.cos(tt * 15) * 0.16, 0.14, 0.1, -0.25]; }
      if (A.a === 'pega') { agacha = Math.sin(Math.min(1, p) * Math.PI); inclina = 0.5 * agacha; olha = 0.4; bD = [-0.9 * agacha - 0.2, 0.1, 0.1, -0.3]; }
      if (A.a === 'joga') { const ida = p < 0.45; gira = ida ? 0.5 * (p / 0.45) : 0.5 - 1.1 * Math.min(1, (p - 0.45) / 0.2); bD = ida ? [0.5 + p * 0.8, 0.1, 0.35, -1.7] : p < 0.65 ? [-2.5, 0.05, 0.15, -0.15] : [-1.1 + (p - 0.65) * 2, 0, 0.12, -0.3]; inclina = ida ? -0.08 : 0.18; }
      if (A.a === 'conversa') { bE = [-0.38 + Math.sin(tt * 2.3) * 0.26, 0.22, 0.14, -1.05 + Math.sin(tt * 3.1) * 0.32]; bD = [-0.45 + Math.cos(tt * 2.7) * 0.3, 0.26, 0.12, -1.15 + Math.cos(tt * 2.2) * 0.34]; olha = Math.sin(tt * 3.4) * 0.07; }
      if (A.a === 'ri') { ri = fim; bE = [-0.55, 0.55, 0.1, -1.75]; bD = [-0.3, 0.2, 0.3, -0.7]; }
      if (A.a === 'palmas') { const bate = Math.abs(Math.sin(tt * 9)); bE = [-1.18, 0.38 + bate * 0.42, 0.06, -1.05]; bD = [-1.18, 0.38 + bate * 0.42, 0.06, -1.05]; }
      if (A.a === 'joinha') { bD = [-1.15 + Math.sin(tt * 5) * 0.05, 0.12, 0.28, -1.62]; olha = -0.05; }
      if (A.a === 'toca') { const sobe = Math.min(1, p / 0.4); bD = [-0.4 - 1.65 * sobe, 0.42 * sobe, 0.05, -0.55 + 0.43 * sobe]; inclina = 0.1 * sobe; if (p > 0.55) bD = [-2.05 + (p - 0.55) * 2.2, 0.42, 0.05, -0.12]; }
      if (A.a === 'brinda') { const sobe = Math.min(1, p / 0.35); bD = [-0.4 - 1.25 * sobe - (p > 0.4 && p < 0.55 ? 0.18 : 0), 0.32, 0.12, -1.05 + 0.6 * sobe]; }
      if (A.a === 'espreguica') { const sobe = Math.sin(Math.min(1, p) * Math.PI); bE = [-2.9 * sobe, 0.2, 0.25, -0.2]; bD = [-2.9 * sobe, 0.2, 0.25, -0.2]; inclina = -0.12 * sobe; }
      if (A.t <= 0) this.acao = null; }
    if (anda || pat) { this.acao = A && (A.a === 'conversa' || A.a === 'joinha') ? A : null; agacha = 0; inclina = 0; }
    // agachado (o pé fica embaixo do quadril) e meio curvado (joelho dobrado, pra alcançar a cabeça da Nega)
    if (agacha > 0) { const q = agacha; pE = [pE[0] + (-1.45 - pE[0]) * q, pE[1] + (1.85 - pE[1]) * q]; pD = [pD[0] + (-1.15 - pD[0]) * q, pD[1] + (2.0 - pD[1]) * q]; }
    if (curva > 0) { const q = curva; pE = [pE[0] + (-0.6 - pE[0]) * q, pE[1] + (1.0 - pE[1]) * q]; pD = [pD[0] + (-0.45 - pD[0]) * q, pD[1] + (0.8 - pD[1]) * q]; }
    const deita = e === 'dorme'; if (deita) { bE = [-0.62, 0.95, 0.1, -1.35]; bD = [-2.75, 0, 0.5, -2.05]; pE = [-0.42, 0.55]; pD = [-0.12, 0.1]; }
    const k = sem ? 1 : Math.min(1, dt * 15); const vai = (r: THREE.Euler, x: number, y: number, z: number) => { r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; };
    vai(this.om[0].rotation, bE[0], bE[1], -bE[2]); vai(this.om[1].rotation, bD[0], -bD[1], bD[2]); this.co[0].rotation.x += (bE[3] - this.co[0].rotation.x) * k; this.co[1].rotation.x += (bD[3] - this.co[1].rotation.x) * k;
    this.qu[0].rotation.x += (pE[0] - this.qu[0].rotation.x) * k; this.qu[1].rotation.x += (pD[0] - this.qu[1].rotation.x) * k; this.jo[0].rotation.x += (pE[1] - this.jo[0].rotation.x) * k; this.jo[1].rotation.x += (pD[1] - this.jo[1].rotation.x) * k;
    const { corpo, tronco, cabeca } = this; corpo.rotation.x = deita ? -Math.PI / 2 : 0; corpo.position.z = deita ? 0.92 : 0; if (deita) { corpo.position.y = 0.6 + Math.sin(f * 0.5) * 0.012; corpo.rotation.y = 0; this.olhos.scale.y = 0.1; cabeca.rotation.set(0.1, 0.12, 0); tronco.rotation.set(0, 0, 0); tronco.position.set(0, 0, 0); return; }
    corpo.position.y = -0.4 * m + (anda ? Math.abs(cs) * (corre ? 0.07 : 0.03) - 0.02 : pat ? 0.14 + Math.sin(f * 3) * 0.008 : 0) - (e === 'danca' ? 0.02 + Math.abs(s) * 0.05 : 0) + salto - agacha * 0.39 - curva * 0.1 + (ri ? Math.abs(Math.sin(this.fase * 9)) * 0.012 * ri : 0);
    tronco.rotation.x = (corre ? 0.16 : anda ? 0.05 : pat ? 0.1 : senta ? (this.jeito === 2 && !A ? -0.16 : 0.05) : 0) + inclina - ri * 0.12; tronco.rotation.y = anda ? s * 0.09 : gira; tronco.rotation.z = e === 'danca' ? s * 0.09 : anda ? 0 : Math.sin(f * 0.32) * 0.012; tronco.scale.y = 1 + (anda ? 0 : Math.sin(f) * 0.004);
    // o tronco gira em volta do quadril (não do pé): inclinado pra frente, continua preso nas pernas
    QUADRIL.set(0, 0.9, 0).applyEuler(tronco.rotation); tronco.position.set(-QUADRIL.x, 0.9 - QUADRIL.y, -QUADRIL.z); corpo.rotation.y = e === 'danca' ? Math.sin(f * 0.5) * 0.4 : 0;
    cabeca.rotation.y = anda || pat ? -s * 0.05 : Math.sin(f * 0.23) * 0.2; cabeca.rotation.z = e === 'danca' ? -s * 0.1 : e === 'fone' ? 0.14 : Math.sin(f * 0.6) * 0.02; cabeca.rotation.x = (e === 'pressa' ? 0.32 : e === 'senta' ? (this.jeito === 3 && !A ? 0.42 : this.jeito === 2 && !A ? -0.1 : 0.12) : e === 'liga' ? Math.sin(f * 1.1) * 0.05 : 0) + olha - ri * 0.3;
    this.molas.forEach((w, i) => { w.rotation.z = (i ? -0.25 : 0.25) + Math.sin(f * 2.2 + i) * (anda || pat || e === 'danca' ? 0.35 : 0.08); });
    this.piscar -= dt; if (this.piscar < 0) this.piscar = 2 + Math.random() * 4; this.olhos.scale.y = this.piscar < 0.09 ? 0.1 : 1;
    if (this.balaoT > 0) { this.balaoT -= dt; if (this.balaoT <= 0) this.balao?.classList.remove('on'); }
  }
  /** Altura da etiqueta, acompanhando pulo e cadeira */
  get alto() { if (this.corpo.rotation.x) return 1.42; return (2.05 + (this.visual.extra === 'cartola' ? 0.16 : this.visual.extra === 'antena' ? 0.1 : 0) + this.corpo.position.y) * this.raiz.scale.y; }
  soltar(pai: THREE.Object3D) { pai.remove(this.raiz); this.proprias.forEach((g) => g.dispose()); this.etiqueta?.remove(); this.balao?.remove(); }
}
