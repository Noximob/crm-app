/**
 * A SEDE — canteiro de obras. Junta as peças paradas numa malha só por pedaço de chão,
 * com a cor (e o brilho) gravados no vértice: cinco mil peças viram umas poucas dezenas
 * de desenhos. É o que deixa o jogo leve em notebook de trabalho, com sombra e tudo.
 */
import * as THREE from 'three';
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
/** Uma peça parada, esperando virar parte da malha */
interface Peca { forma: Forma; cor: string; brilho: number; liso: boolean; m: THREE.Matrix4 }
/** Tamanho do pedaço de chão de cada malha: o que fica fora da tela nem é desenhado */
const PEDACO = 16;

/** Caixa de quina chanfrada: a quina pega a luz como na arredondada, com um décimo dos triângulos */
function chanfro(c = 0.06): THREE.BufferGeometry {
  const h = 0.5; const i = 0.5 - c; const pos: number[] = []; const nor: number[] = []; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, n: THREE.Vector3) => { if (b.clone().sub(a).cross(d.clone().sub(a)).dot(n) < 0) [b, d] = [d, b]; for (const p of [a, b, d]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); } };
  const quad = (q: THREE.Vector3[], n: THREE.Vector3) => { tri(q[0], q[1], q[2], n); tri(q[0], q[2], q[3], n); };
  const em = (a: number, b: number, t: number, ca: number, cb: number, ct: number) => { const p = [0, 0, 0]; p[a] = ca; p[b] = cb; p[t] = ct; return V(p[0], p[1], p[2]); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3; const t = (a + 2) % 3;
    for (const s of [-1, 1]) quad([em(a, b, t, s * h, -i, -i), em(a, b, t, s * h, i, -i), em(a, b, t, s * h, i, i), em(a, b, t, s * h, -i, i)], em(a, b, t, s, 0, 0));
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) quad([em(a, b, t, sa * h, sb * i, -i), em(a, b, t, sa * h, sb * i, i), em(a, b, t, sa * i, sb * h, i), em(a, b, t, sa * i, sb * h, -i)], em(a, b, t, sa, sb, 0).normalize());
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(V(sx * h, sy * i, sz * i), V(sx * i, sy * h, sz * i), V(sx * i, sy * i, sz * h), V(sx, sy, sz).normalize());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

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
  /** a cidade parada, guardada até `concluir`; o quanto as luzes estão acesas (vale pra malha toda) */
  private cidade: Peca[] = []; private pronto = false; private aceso = { value: LUZ_ACESA };

  constructor(private alvo: THREE.Object3D, readonly leve: boolean) {
    this.geos = {
      caixa: new THREE.BoxGeometry(1, 1, 1),
      macia: leve ? new THREE.BoxGeometry(1, 1, 1) : chanfro(),
      cilindro: new THREE.CylinderGeometry(0.5, 0.5, 1, leve ? 10 : 16),
      esfera: leve ? new THREE.IcosahedronGeometry(0.5, 1) : new THREE.SphereGeometry(0.5, 14, 10),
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
  acender(f: number) { this.aceso.value = f; this.acesos.forEach(({ mat, base }) => { mat.emissiveIntensity = base * f; }); }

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
    const pecas: Peca[] = [];
    this.lotes.forEach((l) => {
      if (!l.vidro) { l.m.forEach((m) => pecas.push({ forma: l.forma, cor: l.cor, brilho: l.brilho, liso: l.liso, m })); return; }
      // vidro é pouco e transparente: continua em InstancedMesh, desenhado por último
      const malha = new THREE.InstancedMesh(this.geos[l.forma], this.vidro(l.cor), l.m.length); l.m.forEach((m, i) => malha.setMatrixAt(i, m));
      malha.renderOrder = 2; malha.computeBoundingSphere(); malha.userData.some = some; grupo.add(malha);
    });
    this.lotes.clear();
    // o chão da cidade espera o fim da obra pra virar malha por pedaço; grupo (parede que abaixa, casa) vira malha na hora
    if (grupo === this.alvo && !this.pronto) { for (const p of pecas) this.cidade.push(p); return; }
    this.juntar(pecas, grupo, some, grupo === this.alvo);
  }
  /** Fim da obra: a cidade parada vira poucas malhas, uma por pedaço de chão (e outra pras folhas) */
  concluir() { this.pronto = true; this.juntar(this.cidade, this.alvo, false, true); this.cidade = []; }
  private juntar(pecas: Peca[], grupo: THREE.Object3D, some: boolean, emPedacos: boolean) {
    if (!pecas.length) return; const baldes = new Map<string, Peca[]>(); const p = new THREE.Vector3();
    for (const q of pecas) { let k = q.forma === 'folha' || q.forma === 'fronde' ? 'folha' : 'solida'; if (emPedacos) { p.setFromMatrixPosition(q.m); k += `|${Math.floor(p.x / PEDACO)}|${Math.floor(p.z / PEDACO)}`; } let b = baldes.get(k); if (!b) baldes.set(k, (b = [])); b.push(q); }
    baldes.forEach((lista, k) => { const malha = new THREE.Mesh(this.geometriaJunta(lista), this.matObra(k.startsWith('folha'))); malha.castShadow = !this.leve; malha.receiveShadow = !this.leve; malha.userData.some = some; grupo.add(malha); });
  }
  /** Junta as peças numa geometria só: posição e normal já no lugar, cor no vértice e o brilho/liso num atributo */
  private geometriaJunta(lista: Peca[]): THREE.BufferGeometry {
    let nv = 0; let ni = 0; for (const q of lista) { const g = this.geos[q.forma]; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3); const nor = new Float32Array(nv * 3); const cor = new Float32Array(nv * 3); const mat = new Float32Array(nv * 2); const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const c = new THREE.Color(); const nm = new THREE.Matrix3(); const t = new THREE.Vector3(); let v = 0; let i = 0;
    for (const q of lista) {
      const g = this.geos[q.forma]; const gp = g.attributes.position as THREE.BufferAttribute; const gn = g.attributes.normal as THREE.BufferAttribute; nm.getNormalMatrix(q.m); c.set(suave(q.cor, q.brilho > 0.5 ? LUZ_ACESA : 1));
      for (let j = 0; j < gp.count; j++) { const o = (v + j) * 3; t.fromBufferAttribute(gp, j).applyMatrix4(q.m); pos[o] = t.x; pos[o + 1] = t.y; pos[o + 2] = t.z; t.fromBufferAttribute(gn, j).applyMatrix3(nm).normalize(); nor[o] = t.x; nor[o + 1] = t.y; nor[o + 2] = t.z; cor[o] = c.r; cor[o + 1] = c.g; cor[o + 2] = c.b; mat[(v + j) * 2] = q.brilho; mat[(v + j) * 2 + 1] = q.liso ? 1 : 0; }
      if (g.index) { for (let j = 0; j < g.index.count; j++) idx[i + j] = g.index.getX(j) + v; i += g.index.count; } else { for (let j = 0; j < gp.count; j++) idx[i + j] = v + j; i += gp.count; }
      v += gp.count;
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(cor, 3)); out.setAttribute('aMat', new THREE.BufferAttribute(mat, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  }
  /** O material da malha: cor do vértice; o brilho (aMat.x) acende junto com as luzes da cidade e o liso (aMat.y) reflete */
  private matObra(folha: boolean): THREE.Material {
    const k = folha ? 'obra|folha' : 'obra|solida'; const ja = this.mats.get(k); if (ja) return ja;
    const m = this.leve ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: folha }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: folha ? 0.95 : 0.78, metalness: 0 });
    if (folha) m.side = THREE.DoubleSide; const aceso = this.aceso;
    // textura sem imagem: um grão leve (ruído pela posição no mundo) quebra a cor chapada, e o pé de parede e de móvel
    // escurece um pouco, como sombra de contato. Tudo no próprio desenho, sem custo de imagem nem de passada a mais.
    m.onBeforeCompile = (s) => {
      s.uniforms.uAceso = aceso;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMat;\nvarying vec2 vMat;\nvarying vec3 vMundo;\nvarying float vLado;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvLado = 1.0 - abs(normalize(mat3(modelMatrix) * objectNormal).y);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uAceso; varying vec2 vMat; varying vec3 vMundo; varying float vLado;
float graoH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float grao(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(graoH(i), graoH(i + vec3(1, 0, 0)), f.x), mix(graoH(i + vec3(0, 1, 0)), graoH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(graoH(i + vec3(0, 0, 1)), graoH(i + vec3(1, 0, 1)), f.x), mix(graoH(i + vec3(0, 1, 1)), graoH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.95 + 0.09 * grao(vMundo * 2.7);\ndiffuseColor.rgb *= mix(1.0, mix(0.68, 1.0, smoothstep(0.02, 0.75, vMundo.y)), vLado * step(vMat.x, 0.01));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vMat.x * uAceso;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.26, step(0.5, vMat.y));')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.35, step(0.5, vMat.y));');
    };
    m.customProgramCacheKey = () => k; this.mats.set(k, m); return m;
  }
  /** Vidro das divisórias: um material só, transparente e com um reflexo frio. Barato: sem refração. */
  private vidro(cor: string) {
    const k = `vidro|${cor}`;
    let v = this.mats.get(k) as THREE.MeshStandardMaterial | undefined;
    if (!v) { v = new THREE.MeshStandardMaterial({ color: cor, transparent: true, opacity: this.leve ? 0.32 : 0.24, roughness: 0.05, metalness: 0.25, depthWrite: false }); this.mats.set(k, v); }
    return v;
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
