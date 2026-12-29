/** Tudo que está fora das salas: chão, caminhos, praia, mar, céu, prédio da temporada, campinho e a cidade ao fundo. */
import * as THREE from 'three';
import { suave, type Obra } from './obra';
import { ondas, painel, textura, FONTE } from './texturas';
import { letreiro } from './moveis';
import { CAMPINHO, MUNDO, PREDIO, REDES } from './salas';
import { fracaoVendida, type PredioRegiao } from './regiao';

export interface Cenario {
  matGrama: THREE.MeshLambertMaterial; matPedra: THREE.MeshLambertMaterial; matBorda: THREE.MeshLambertMaterial; matAreia: THREE.MeshLambertMaterial; matMosaico: THREE.MeshLambertMaterial; matMar: THREE.MeshStandardMaterial;
  mar: THREE.Mesh; marBase: Float32Array; espuma: THREE.Mesh[]; ceu: THREE.Mesh; estrelas: THREE.Points; astro: THREE.Mesh; nuvens: THREE.Group[]; morros: THREE.MeshLambertMaterial[];
  barcos: THREE.Group[]; roda: THREE.Group; balao: THREE.Group; gaivotas: THREE.Group[]; predio: THREE.Group; guindaste: THREE.Group; bola: THREE.Mesh; postes: [number, number][];
}
const LARG = 190; const FUNDO = 150; const CX = 0; const CZ = 14;

/** Máscara do chão: branco onde tem caminho. Cantos redondos de graça. */
function mascara(folga: number, areia: boolean): THREE.CanvasTexture {
  const esc = 11; const w = LARG * esc; const h = FUNDO * esc;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  const X = (x: number) => (x - CX + LARG / 2) * esc; const Z = (z: number) => (z - CZ + FUNDO / 2) * esc;
  if (areia) {
    g.beginPath(); for (let z = -59; z <= 87; z += 2) g.lineTo(X(37.6 - folga + Math.sin(z * 0.16) * 0.9 + Math.sin(z * 0.41) * 0.35 - (z < -18 ? (-18 - z) * 0.12 : 0)), Z(z)); for (let z = 87; z >= -59; z -= 2) g.lineTo(X(48.6 + folga + Math.sin(z * 0.13 + 1) * 1.1 + Math.sin(z * 0.37) * 0.4), Z(z)); g.closePath(); g.fill();
  } else {
    const r = (x0: number, z0: number, x1: number, z1: number, raio = 1.8) => { g.beginPath(); g.roundRect(X(x0 - folga), Z(z0 - folga), (x1 - x0 + folga * 2) * esc, (z1 - z0 + folga * 2) * esc, (raio + folga) * esc); g.fill(); };
    r(-36.6, -10.2, 36.4, -5.0); r(-36.6, 6.1, 36.8, 12.5); r(-36, 22.6, 36.4, 28.0);      // ruas
    r(-23.6, -8, -19.9, 27); r(-10.1, -8, -7.4, 27); r(7.4, -8, 10.1, 27); r(19.9, -8, 22.1, 27); r(4.0, 9, 5.6, 27); r(17.4, 9, 20.1, 27); // travessas
    r(-23.6, -9, 22.4, 12.4, 0.4);                     // praça
    g.beginPath(); g.arc(X(0), Z(8.2), (6.6 + folga) * esc, 0, 7); g.fill();
    r(-36.6, 3, -23.6, 8); r(22.4, 3, 36.4, 8); r(-36, 21, 18, 24); r(20, 21, 36.6, 24); r(35, -9.4, 41, -6.6); r(-36, 39.6, 36.4, 45.4); r(4.4, 26, 11.2, 41); r(-11.6, 26, -8.8, 41); r(-36, 54, 34, 55.8); r(29.9, 26, 34.4, 42);
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

export const MORROS = ['#8fa878', '#7f9d72', '#a3b585'];
export function montarCenario(ob: Obra, cena: THREE.Object3D): Cenario {
  const leve = ob.leve; const c = {} as Cenario;
  const chao = (y: number, mat: THREE.Material, w = LARG, x = CX) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, FUNDO), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, CZ); m.receiveShadow = !leve; cena.add(m); return m; };
  c.matGrama = new THREE.MeshLambertMaterial({ map: textura('grama', 135 / 7, FUNDO / 7) });
  c.matBorda = new THREE.MeshLambertMaterial({ alphaMap: mascara(0.26, false), alphaTest: 0.5 });
  c.matPedra = new THREE.MeshLambertMaterial({ map: textura('pedra', LARG / 3.3, FUNDO / 3.3), alphaMap: mascara(0, false), alphaTest: 0.5 });
  c.matAreia = new THREE.MeshLambertMaterial({ map: textura('areia', LARG / 9, FUNDO / 9), alphaMap: mascara(0, true), alphaTest: 0.5 });
  chao(-0.06, c.matGrama, 135, -27); chao(-0.02, c.matBorda); chao(0.02, c.matPedra); chao(0.0, c.matAreia);

  // mosaico da praça: calçada de pedra portuguesa com ondas e, no meio, a marca da Nox acesa (o N no círculo neon)
  const mosaico = painel(1024, 1024, (g, w) => {
    const m = w / 2; let q = 77; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; const disco = (R: number, cor: string) => { g.fillStyle = cor; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill(); }; const PRETA = '#4a4a4c'; const CLARA = '#e9e1d2';
    disco(512, CLARA); disco(500, PRETA); disco(478, CLARA);
    for (const R of [430, 372, 314]) { g.beginPath(); for (let i = 0; i <= 360; i++) { const a = (i * Math.PI) / 180; const k = R + Math.sin(a * 12 + R) * 15 + 12; g.lineTo(m + Math.cos(a) * k, m + Math.sin(a) * k); } for (let i = 360; i >= 0; i--) { const a = (i * Math.PI) / 180; const k = R + Math.sin(a * 12 + R) * 15 - 12; g.lineTo(m + Math.cos(a) * k, m + Math.sin(a) * k); } g.fillStyle = PRETA; g.fill(); }
    disco(268, PRETA); disco(252, '#121318'); const anel = (R: number, l: number, glow: number) => { g.save(); g.shadowColor = '#ff1e56'; g.shadowBlur = glow; g.strokeStyle = '#ff3364'; g.lineWidth = l; g.beginPath(); g.arc(m, m, R, 0, 7); g.stroke(); g.restore(); };
    anel(200, 26, 40); anel(232, 4, 12); g.save(); g.shadowColor = '#ff1e56'; g.shadowBlur = 46; g.fillStyle = '#ff3364'; g.font = `700 270px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', m, m + 14); g.restore();
    for (let y = 0; y < w; y += 9) for (let x = (y / 9) % 2 ? 4 : 0; x < w; x += 9) { const c = r(); g.fillStyle = c > 0.5 ? `rgba(255,250,240,${(c - 0.5) * 0.24})` : `rgba(40,34,30,${(0.5 - c) * 0.26})`; g.fillRect(x, y, 8, 8); g.fillStyle = 'rgba(50,42,36,.16)'; g.fillRect(x + 8, y, 1, 9); g.fillRect(x, y + 8, 9, 1); }
  });
  const neon = painel(512, 512, (g, w) => { const m = w / 2; g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#ff3364'; g.lineWidth = 13; g.beginPath(); g.arc(m, m, 100, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(m, m, 116, 0, 7); g.stroke(); g.fillStyle = '#ff3364'; g.font = `700 135px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', m, m + 7); });
  c.matMosaico = new THREE.MeshLambertMaterial({ map: mosaico, emissive: '#ffffff', emissiveMap: neon, emissiveIntensity: 0.55 }); const mo = new THREE.Mesh(new THREE.CircleGeometry(3.7, 64), c.matMosaico); mo.rotation.x = -Math.PI / 2; mo.position.set(0, 0.04, 9.3); mo.receiveShadow = !leve; cena.add(mo);

  // ── verde: árvores, moitas, flores ──
  const arv: [number, number, number][] = [[-37, -18, 1.3], [-23, -19.5, 1.2], [13, -20, 1.15], [30.5, -17, 1.3], [33.5, -13, 1.05], [-37, 10, 1.1], [-37.2, 27, 1.25], [-31, 36, 1.4], [-35, 33, 1.15], [-10.2, 36, 1.1], [36.4, 36.5, 1.1], [34.4, 50, 1.2], [35.4, 55, 1.0], [-10.2, 32.6, 0.95], [-37, -4.5, 1.05], [-3.5, -9.6, 0.01]];
  arv.forEach(([x, z, t], i) => { if (t > 0.1) ob.arvore(x, z, t, ['#6fa05a', '#7aa862', '#93ad5e', '#5f9462'][i % 4]); });
  ([[38.6, -15.5, 1.05], [44.8, 4.2, 1.05], [38.5, 9.2, 1], [38.9, 29.4, 1.05], [38.6, 36.4, 1.05], [39.2, 47, 1.05], [44.6, 53, 1], [46.4, 22.6, 0.85]] as [number, number, number][]).forEach(([x, z, t]) => ob.coqueiro(x, z, t));
  // redes: quem tá fora descansa aqui
  REDES.forEach(([x, z], i) => {
    const pano = [['#d9c8a6', '#a8644c'], ['#e4dccb', '#5b7f7a'], ['#d9c8a6', '#b98a4e'], ['#e4dccb', '#6f7f95']][i % 4]; ob.sentavel(x, z, Math.PI / 2, 'dorme');
    for (const s of [-1, 1]) { ob.cil('#8a6a4c', x + s * 1.72, 0, z, 0.065, 1.62, { solido: true }); ob.cx('#cbb894', x + s * 1.42, 1.2, z, 0.72, 0.03, 0.03, { tomba: s * 0.72, dura: true }); }
    for (let k = 0; k < 11; k++) { const t = (k - 5) / 5; ob.cx(pano[k % 3 === 1 ? 1 : 0], x + t * 1.14, 0.5 + t * t * 0.46, z, 0.25, 0.045, 0.98 - t * t * 0.3, { tomba: t * 0.62, dura: true }); }
  });
  const cf = ['#ff5c8a', '#ffd04a', '#ffffff', '#b48cff', '#ff8a3d'];
  const canteiro = (x: number, z: number, w: number, d: number) => {
    ob.cx('#fff3e4', x, 0, z, w, 0.34, d, { solido: true }); ob.cx('#6b4a33', x, 0.3, z, w - 0.24, 0.07, d - 0.24, { dura: true });
    for (let i = 0; i < w * d * 5; i++) { const px = x + (((i * 0.618) % 1) - 0.5) * (w - 0.5); const pz = z + (((i * 0.381) % 1) - 0.5) * (d - 0.5); if (i % 3) ob.folha(i % 2 ? '#5f9a55' : '#7fb068', px, 0.5, pz, 0.36, 0.34, 0.36, { giro: i }); else ob.bola(cf[i % 5], px, 0.72, pz, 0.21); }
  };
  canteiro(-15, 9.3, 3.4, 1.2); canteiro(15, 9.3, 3.4, 1.2); canteiro(-29.5, 9.4, 3.4, 1.2); canteiro(28.6, 9.4, 3.4, 1.2); canteiro(-28, -7.6, 3.0, 1.1); canteiro(4.5, -7.6, 3.2, 1.1); canteiro(-15, -7.6, 3.2, 1.1); canteiro(17.5, -7.6, 3.2, 1.1); canteiro(-15.5, 25.3, 3.4, 1.1); canteiro(10.5, 25.3, 3.4, 1.1); canteiro(-31, 25.3, 3, 1.1); canteiro(-20.5, 42.6, 3.6, 1.2); canteiro(-3.5, 42.6, 3.6, 1.2); canteiro(9.6, 42.6, 3, 1.2); canteiro(21.5, 42.6, 3.6, 1.2);
  for (let i = 0; i < 110; i++) { const x = -60 + ((i * 47.3) % 98); const z = -44 + ((i * 31.7) % 118); const dentro = (x > -38.5 && z > -21 && z < 57.5) || (x > -81 && x < -40 && z > -1 && z < 57.5) || (z > 56 && z < 66.5 && x < 38); if (dentro) continue; /* a cidade, o terreno da Nox e a rua da frente */ if (Math.hypot(x - PREDIO.x, z - PREDIO.z) < 11 || (z < -20 && x > -14 && x < 9)) continue; ob.arvore(x, z, 1.1 + ((i * 7) % 5) * 0.16, ['#6fa05a', '#7aa862', '#93ad5e', '#5f9462'][i % 4]); }
  for (let i = 0; i < 44; i++) ob.folha(i % 3 ? '#84ab66' : '#6b9857', [-23, -4, 13.5, 29.6][i % 4] + ((i * 0.37) % 1.2) - 0.6, 0.03, -19.8 + ((i * 7.3) % 9), 0.3, 0.38, 0.3, { giro: i });

  // ── postes de luz ──
  c.postes = [[-22, -4.6], [-9, -4.6], [9, -4.6], [21, -4.6], [-22.4, 5.7], [-9.2, 5.7], [9.2, 5.7], [21.4, 5.7], [-23.2, 28.4], [-9.8, 28.4], [5.6, 28.4], [30.8, 28.4], [-21.4, 45.9], [-4.4, 45.9], [10.1, 45.9], [21.4, 45.9], [33, 45.9], [-10.2, 39.4], [4.6, 39.2]];
  c.postes.forEach(([x, z]) => { ob.cil('#2b2f36', x, 0, z, 0.16, 0.07); ob.cil('#2b2f36', x, 0, z, 0.055, 3.7, { solido: true }); ob.cx('#2b2f36', x + 0.3, 3.6, z, 0.74, 0.07, 0.13, { dura: true }); ob.cx('#fff3d6', x + 0.46, 3.565, z, 0.38, 0.03, 0.09, { brilho: 2.0, dura: true }); });
  const banco = (x: number, z: number, g: number) => { ob.cx('#c98650', x, 0.42, z, 1.9, 0.1, 0.55, { giro: g }); ob.cx('#c98650', x - Math.sin(g) * 0.27, 0.62, z - Math.cos(g) * 0.27, 1.9, 0.42, 0.09, { giro: g }); for (const s of [-1, 1]) ob.cx('#3b2f55', x + Math.cos(g) * 0.75 * s, 0, z - Math.sin(g) * 0.75 * s, 0.12, 0.44, 0.45, { giro: g }); ob.bloquear(x, z, Math.abs(Math.cos(g)) * 1.9 + Math.abs(Math.sin(g)) * 0.6, Math.abs(Math.sin(g)) * 1.9 + Math.abs(Math.cos(g)) * 0.6); for (const s of [-1, 1]) ob.sentavel(x + Math.cos(g) * 0.46 * s, z - Math.sin(g) * 0.46 * s, g); };
  // ── a praça: onde ficava a rua da convivência. Árvore, banco, canteiro e um chafariz no meio ──
  {
    const cz = 49.7; ob.cil('#e9e4da', -1, 0, cz, 2.25, 0.45, { solido: true }); ob.cil('#7fd0f2', -1, 0.4, cz, 1.98, 0.06, { liso: true, brilho: 0.12 }); ob.cil('#e9e4da', -1, 0, cz, 0.3, 1.3); ob.cil('#e9e4da', -1, 1.22, cz, 0.82, 0.14); ob.cil('#7fd0f2', -1, 1.34, cz, 0.7, 0.04, { liso: true, brilho: 0.15 }); ob.bola('#bfe9fb', -1, 1.55, cz, 0.22, 0.34, 0.22, { brilho: 0.2 });
    for (const [x, z] of [[-30, 47.4], [-21, 52.2], [-13, 47.4], [10, 52.2], [18, 47.4], [27, 52.2]] as [number, number][]) { ob.cx('#8a6248', x, 0.02, z, 3.2, 0.32, 1.5); for (let k = 0; k < 9; k++) ob.bola(['#ff7aa8', '#ffd04a', '#fff6ea', '#b48cff'][k % 4], x - 1.3 + (k % 5) * 0.65, 0.46, z - 0.35 + Math.floor(k / 5) * 0.7, 0.26, 0.2, 0.26); ob.bloquear(x, z, 3.2, 1.5); }
    for (const [x, z, t] of [[-34, 50.5, 0.95], [-25.5, 47.2, 1.05], [-17, 52.4, 1], [-7.5, 47.1, 0.9], [5.5, 47.1, 0.95], [14, 52.4, 1.05], [22.5, 47.2, 1], [31.5, 50.5, 0.9]] as [number, number, number][]) ob.arvore(x, z, t, ['#6fa05a', '#5f9a55', '#7fb068'][Math.round(x) & 1 ? 1 : 0]);
    banco(-6.2, 52.6, Math.PI); banco(4.2, 52.6, Math.PI); banco(-6.2, 46.8, 0); banco(4.2, 46.8, 0); banco(-28, 52.6, Math.PI); banco(24.6, 46.8, 0);
  }
  banco(-19, 12.6, Math.PI); banco(-3, 12.9, Math.PI); banco(24.6, 12.9, Math.PI); banco(-26, -4.6, Math.PI); banco(1.2, 28.5, Math.PI); banco(-26, 22.4, 0); banco(-27, 42.2, 0); banco(15.6, 42.2, 0); banco(29, 42.2, 0);

  // ── praia ──
  c.matMar = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0.05, vertexColors: true, normalMap: leve ? null : ondas(26, 44), normalScale: new THREE.Vector2(0.55, 0.55) });
  const gm = new THREE.PlaneGeometry(110, 190, leve ? 20 : 40, leve ? 30 : 64); gm.rotateX(-Math.PI / 2); { const p = gm.attributes.position; const cv = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getX(i) + 53) / 34)); const raso = [1.75, 1.6, 1.35]; const fundo = [0.7, 0.82, 0.95]; for (let q = 0; q < 3; q++) cv[i * 3 + q] = raso[q] + (fundo[q] - raso[q]) * Math.sqrt(k); } gm.setAttribute('color', new THREE.BufferAttribute(cv, 3)); } c.mar = new THREE.Mesh(gm, c.matMar); c.mar.position.set(100.5, -0.3, 0); cena.add(c.mar); c.marBase = Float32Array.from(gm.attributes.position.array as Float32Array);
  const tex = painel(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(255,255,255,${0.95 - k * 0.3})`; g.lineWidth = 13 - k * 4; g.beginPath(); for (let y = 0; y <= h; y += 6) g.lineTo(24 + k * 30 + Math.sin((y / h) * Math.PI * 4 + k) * 11 + Math.sin((y / h) * Math.PI * 14 + k) * 4, y); g.stroke(); } }); tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 11);
  c.espuma = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 150), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; m.position.set(48.2 + i * 2.6, 0.05 - i * 0.03, 0); m.renderOrder = 1; cena.add(m); return m; });
  const guarda = (x: number, z: number, a: string, b: string, inc: number) => { ob.cil('#fffaf0', x, 0, z, 0.05, 2.2); for (let i = 0; i < 8; i++) { const g = (i / 8) * Math.PI * 2; ob.cx(i % 2 ? a : b, x + Math.cos(g) * 0.62, 2.05, z + Math.sin(g) * 0.62, 1.22, 0.07, 0.98, { giro: -g, tomba: -0.3 + inc * 0, dura: true }); } ob.cil(a, x, 2.22, z, 0.2, 0.1); };
  ([[42.6, 7.4, '#ff4d6d', '#fffaf0'], [43.4, 32.2, '#4fb4ff', '#fffaf0'], [42.2, 38.6, '#ffd04a', '#ff8a3d'], [43.4, 55.2, '#b48cff', '#fffaf0']] as [number, number, string, string][]).forEach(([x, z, a, b]) => { guarda(x, z, a, b, 0); ob.cx(a, x + 1.1, 0.2, z + 0.7, 0.75, 0.12, 1.7, { giro: 0.25 }); ob.cx(a, x + 0.92, 0.3, z - 0.18, 0.72, 0.1, 0.75, { giro: 0.25, incl: -0.75 }); ob.bola(b === '#fffaf0' ? '#ffd04a' : '#fffaf0', x - 1.0, 0.24, z + 0.9, 0.46); });
  ob.cx('#ff4d6d', 40.4, 0.04, 18.6, 1.2, 0.03, 2.1, { giro: 0.3, dura: true }); ob.cx('#fffaf0', 40.4, 0.06, 18.6, 0.4, 0.03, 2.1, { giro: 0.3, dura: true });
  // pier (a ponte das ilhas continua daqui)
  // o píer da Armação: placa e os barcos de pesca coloridos amarrados (Penha é vila de pescador)
  { const placa = letreiro('Píer da Armação', '#2fa3c4', 4.2); placa.scale.setScalar(0.62); placa.position.set(46.2, 2.25, 26.0); cena.add(placa); ob.cx('#2b2f36', 46.2, 0, 26.05, 0.08, 2.0, 0.08, { dura: true });
    ([[50.2, 25.0, '#e2574c', 0.4], [53.6, 30.3, '#2f8fdc', -0.3], [56.6, 25.4, '#f2c14e', 0.2]] as [number, number, string, number][]).forEach(([x, z, cor, g]) => { ob.cx(cor, x, -0.12, z, 1.3, 0.42, 3.4, { giro: g }); ob.cx('#f3f2ef', x, 0.28, z, 1.36, 0.08, 3.46, { giro: g, dura: true }); ob.cx('#f3f2ef', x - Math.sin(g) * 0.5, 0.3, z - Math.cos(g) * 0.5, 0.8, 0.55, 0.9, { giro: g }); ob.cil('#8a5c3a', x + Math.sin(g) * 1.1, 0.3, z + Math.cos(g) * 1.1, 0.04, 1.6); }); }
  for (let i = 0; i < 7; i++) ob.cx(i % 2 ? '#c98f5a' : '#b98050', 46.6 + i * 1.02, 0.22, 27.6, 0.96, 0.12, 2.6); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ob.cil('#8a5c3a', 48 + i * 2.6, -1, 27.6 + s * 1.35, 0.13, 2.2);

  // ── campinho ──
  { const { x, z, w, d } = CAMPINHO; for (let i = 0; i < 8; i++) ob.cx(i % 2 ? '#86b36a' : '#78a55f', x - w / 2 + (i + 0.5) * (w / 8), 0, z, w / 8, 0.06, d, { dura: true }); const l = '#ffffff';
    for (const s of [-1, 1]) { ob.cx(l, x, 0.06, z + s * (d / 2 - 0.15), w - 0.2, 0.015, 0.1, { dura: true }); ob.cx(l, x + s * (w / 2 - 0.15), 0.06, z, 0.1, 0.015, d - 0.2, { dura: true }); const gx = x + s * (w / 2 - 0.1); for (const q of [-1.4, 1.4]) { ob.cil('#fff', gx, 0.05, z + q, 0.07, 1.6, { solido: true }); ob.cx('#dfe6f2', gx + s * 0.75, 0.05, z + q, 0.06, 0.06, 0.06); } ob.cil('#fff', gx, 1.62, z, 0.07, 2.9, { deitado: 'z' }); for (let k = 0; k < 7; k++) ob.cx('#e9eef8', gx + s * 0.55, 0.05, z - 1.4 + k * 0.466, 0.025, 1.5, 0.025, { dura: true }); for (let k = 0; k < 4; k++) ob.cx('#e9eef8', gx + s * 0.55, 0.2 + k * 0.42, z, 0.025, 0.025, 2.8, { dura: true }); }
    ob.cx(l, x, 0.06, z, 0.1, 0.015, d - 0.2, { dura: true }); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; ob.cx(l, x + Math.cos(a) * 1.7, 0.06, z + Math.sin(a) * 1.7, 0.1, 0.015, 0.4, { giro: -a, dura: true }); }
    const tb = painel(256, 128, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2d2440'; for (let i = 0; i < 9; i++) { const px = (i % 3) * 86 + (Math.floor(i / 3) % 2) * 43 + 20; const py = 22 + Math.floor(i / 3) * 42; g.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.lineTo(px + Math.cos(a) * 13, py + Math.sin(a) * 11); } g.fill(); } });
    c.bola = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 16), new THREE.MeshLambertMaterial({ map: tb })); c.bola.position.set(x, 0.39, z); c.bola.castShadow = !leve; cena.add(c.bola); }

  // ── o prédio da temporada e o guindaste ──
  c.predio = new THREE.Group(); c.predio.position.set(PREDIO.x, 0, PREDIO.z); cena.add(c.predio);
  ob.cx('#d9c3b0', PREDIO.x, -0.1, PREDIO.z, 17, 0.28, 11, { dura: true }); for (let i = 0; i < 7; i++) { ob.cx(i % 2 ? '#ffd04a' : '#ff8a3d', PREDIO.x - 7.5 + i * 2.5, 0.18, PREDIO.z + 5.3, 2.2, 0.75, 0.12); }
  for (let i = 0; i < 22; i++) { ob.cx('#ffb020', PREDIO.x + 7.4, i * 1.25, PREDIO.z - 0.5, 0.62, 0.09, 0.62, { dura: true }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ob.cx('#ffb020', PREDIO.x + 7.4 + a * 0.28, i * 1.25, PREDIO.z - 0.5 + b * 0.28, 0.09, 1.25, 0.09, { dura: true }); ob.cx('#ff9500', PREDIO.x + 7.4, i * 1.25 + 0.6, PREDIO.z - 0.22, 0.06, 1.3, 0.06, { tomba: i % 2 ? 0.5 : -0.5, dura: true }); }
  c.guindaste = new THREE.Group(); c.guindaste.position.set(7.4, 27.6, -0.5); c.predio.add(c.guindaste);
  const pg = (cor: string, x: number, y: number, z: number, w: number, h: number, d: number, b = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ob.mat(cor, b)); m.position.set(x, y, z); m.castShadow = !leve; c.guindaste.add(m); return m; };
  pg('#ffb020', -5, 0.5, 0, 16, 0.14, 0.14); pg('#ffb020', -5, 0, -0.35, 16, 0.12, 0.12); pg('#ffb020', -5, 0, 0.35, 16, 0.12, 0.12); for (let i = 0; i < 16; i++) { const m = pg('#ff9500', -12.5 + i, 0.25, 0, 0.09, 0.7, 0.09); m.rotation.z = i % 2 ? 0.6 : -0.6; } pg('#fff6ea', 0, -0.55, 0.5, 0.95, 1.0, 0.9); pg('#8fdcff', 0, -0.45, 0.98, 0.75, 0.5, 0.05, 0.3); pg('#6d6078', 2.5, -0.5, 0, 1.3, 1.0, 1.0); pg('#ffb020', 0, 1.0, 0, 0.3, 1.7, 0.3); pg('#2d2440', -10.5, -2.6, 0, 0.05, 5.2, 0.05); pg('#ff3f5f', -10.5, -5.3, 0, 1.5, 0.3, 0.8, 0.3);

  // ── cidade, morros, roda-gigante e balão ao longe ──
  c.morros = MORROS.map((cor) => new THREE.MeshLambertMaterial({ color: cor }));
  ([[-60, -52, 62, 26, 0], [-20, -66, 74, 32, 1], [34, -70, 58, 24, 2], [-124, -24, 46, 24, 1], [-122, 30, 44, 18, 0], [66, -88, 40, 16, 1]] as number[][]).forEach(([x, z, w, h, i]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18), c.morros[i]); m.scale.set(w, h, w * 0.7); m.position.set(x, -1, z); cena.add(m); });
  // A cidade do fundo, moderna: torre de praia branca com sacada corrida, quarteirão de Barcelona
  // (fachada clara, janela alta e sacadinha de ferro) e prédio de vidro com aleta branca.
  const FACHADA = ['#efe6d6', '#e6d5b8', '#f2ece2']; const VIDRO_ESCURO = '#4f6e8c'; const ACESA = '#ffe2a6';
  for (let i = 0; i < 26; i++) {
    const x = -52 + i * 4.1; const z = -39 - ((i * 7) % 5) * 1.6; if (x > -14 && x < 7 && z > -40) continue; const tipo = (i * 5) % 3; const longe = x > 34;
    if (tipo === 0) { // torre de praia
      const w = 3.0 + (i % 2) * 0.5; const andares = 9 + ((i * 13) % 7); const h = andares * 1.0;
      ob.cx('#f3f2ef', x, 0, z, w, h, 2.8, { dura: true }); ob.cx('#2b2f36', x, h, z, w + 0.1, 0.18, 2.9, { dura: true });
      if (!longe) for (let a = 0; a < andares; a++) { ob.cx('#f7f7f5', x, 0.9 + a, z + 0.25, w + 0.36, 0.08, 3.3, { dura: true }); ob.cx((i + a * 3) % 5 ? VIDRO_ESCURO : ACESA, x, 0.25 + a, z + 1.41, w - 0.2, 0.62, 0.04, { dura: true, liso: true, brilho: (i + a * 3) % 5 ? 0 : 0.6 }); }
    } else if (tipo === 1) { // quarteirão de Barcelona
      const w = 3.6; const andares = 5 + (i % 3); const h = andares * 1.05 + 0.4;
      ob.cx(FACHADA[i % 3], x, 0, z, w, h, 2.8, { dura: true }); ob.cx('#d6c6ab', x, h, z, w + 0.2, 0.16, 3.0, { dura: true }); ob.cx('#c9a989', x, 0, z + 1.41, w, 0.9, 0.04, { dura: true });
      if (!longe) for (let a = 0; a < andares - 1; a++) for (let b = 0; b < 3; b++) { const px = x - 1.15 + b * 1.15; const y = 1.1 + a * 1.05; ob.cx((i + a + b) % 4 ? '#5a6672' : ACESA, px, y, z + 1.41, 0.42, 0.7, 0.04, { dura: true, brilho: (i + a + b) % 4 ? 0 : 0.6 }); ob.cx('#2b2f36', px, y - 0.04, z + 1.6, 0.66, 0.04, 0.36, { dura: true }); ob.cx('#2b2f36', px, y + 0.02, z + 1.77, 0.66, 0.26, 0.02, { dura: true }); }
    } else { // vidro com aleta
      const w = 3.2; const h = 11 + ((i * 7) % 6) * 1.3;
      ob.cx('#6d93b6', x, 0, z, w, h, 2.8, { dura: true, liso: true }); ob.cx('#f3f2ef', x, h, z, w + 0.2, 0.3, 3.0, { dura: true }); ob.cx('#f3f2ef', x, 0, z, w + 0.1, 1.0, 2.9, { dura: true });
      if (!longe) for (let b = 0; b < 6; b++) ob.cx('#f3f2ef', x - w / 2 + 0.2 + b * ((w - 0.4) / 5), 1.0, z + 1.43, 0.07, h - 1.0, 0.12, { dura: true });
    }
  }
  c.roda = new THREE.Group(); c.roda.position.set(-33, 11.5, -40); cena.add(c.roda); const cr = ['#ff4d8d', '#ffd04a', '#4fb4ff', '#3fe08a']; const aro = (r: number) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.17, 6, 48), ob.mat('#fff3e4', 0.35)); c.roda.add(m); }; aro(9); aro(8.1);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 9, 0.14), ob.mat('#fff3e4', 0.2)); r.position.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0); r.rotation.z = a - Math.PI / 2; c.roda.add(r); const k = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.2), ob.mat(cr[i % 4], 0.55)); k.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0); k.userData.cabine = true; c.roda.add(k); }
  for (const s of [-1, 1]) ob.cx('#cdbfe6', -33 + s * 2.7, 0, -40.8, 0.5, 12, 0.5, { tomba: s * 0.44, dura: true });
  c.balao = new THREE.Group(); const gomos = ['#ff4d6d', '#ffd04a', '#fff6ea', '#4fb4ff']; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3, 4, 14, (i / 12) * Math.PI * 2, Math.PI / 6), ob.mat(gomos[i % 4], 0.12)); m.scale.y = 1.15; c.balao.add(m); } const cesto = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), ob.mat('#a8703f')); cesto.position.y = -4.9; c.balao.add(cesto); c.balao.position.set(26, 20, -42); cena.add(c.balao);

  // ── céu ──
  c.ceu = new THREE.Mesh(new THREE.SphereGeometry(175, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { alto: { value: new THREE.Color() }, baixo: { value: new THREE.Color() } }, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform vec3 alto; uniform vec3 baixo; varying float y; void main(){ gl_FragColor = vec4(mix(baixo, alto, smoothstep(-0.02, 0.55, y)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); c.ceu.renderOrder = -5; cena.add(c.ceu);
  const est = new Float32Array(1200); for (let i = 0; i < 400; i++) { const a = i * 2.39996; const r = 150; const y = 0.08 + ((i * 0.618) % 1) * 0.8; const q = Math.sqrt(1 - y * y); est[i * 3] = Math.cos(a) * q * r; est[i * 3 + 1] = y * r; est[i * 3 + 2] = Math.sin(a) * q * r; } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(est, 3)); c.estrelas = new THREE.Points(ge, new THREE.PointsMaterial({ color: '#ffffff', size: 0.9, fog: false, toneMapped: false })); cena.add(c.estrelas);
  c.astro = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 18), new THREE.MeshBasicMaterial({ color: '#fff0c0', fog: false, toneMapped: false })); c.astro.position.set(52, 46, -128); cena.add(c.astro);
  const mn = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f86a8', emissiveIntensity: 0.4 }); const gn = new THREE.SphereGeometry(0.5, 16, 12); c.nuvens = [];
  for (let i = 0; i < 11; i++) { const n = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(gn, mn); m.position.set((k - 2) * 2.1, Math.sin(k * 1.9) * 0.6, (k % 2) * 0.8); m.scale.set(4.4 - Math.abs(k - 2) * 0.8, 2.5 - Math.abs(k - 2) * 0.45, 2.8); n.add(m); } n.position.set(-85 + i * 17, 27 + ((i * 5) % 4) * 4, -62 - ((i * 7) % 5) * 7); n.scale.setScalar(1 + (i % 3) * 0.35); cena.add(n); c.nuvens.push(n); }

  // ── barcos e gaivotas ──
  c.barcos = ([[60, 4, '#ff4d6d'], [84, 24, '#4fb4ff'], [59, 46, '#ffd04a']] as [number, number, string][]).map(([x, z, cor]) => { const b = new THREE.Group(); const m = (g: THREE.BufferGeometry, k: string, y: number, px = 0) => { const q = new THREE.Mesh(g, ob.mat(k)); q.position.set(px, y, 0); q.castShadow = false; b.add(q); return q; }; m(new THREE.BoxGeometry(3.6, 0.7, 1.4), '#fff6ea', 0.3); m(new THREE.BoxGeometry(3.7, 0.2, 1.5), cor, 0.68); m(new THREE.ConeGeometry(0.72, 1.3, 4), '#fff6ea', 0.3, 2.3).rotation.z = -Math.PI / 2; m(new THREE.CylinderGeometry(0.06, 0.06, 4.6), '#8a5c3a', 2.8); const vela = m(new THREE.ConeGeometry(1.5, 3.6, 3), cor, 2.9, -0.65); vela.scale.z = 0.06; b.position.set(x, 0, z); cena.add(b); return b; });
  c.gaivotas = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); const corpo = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.75, 6), ob.mat('#ffffff', 0.25)); corpo.rotation.x = Math.PI / 2; g.add(corpo); for (const s of [-1, 1]) { const a = new THREE.Group(); const q = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.28), ob.mat('#e8eef8', 0.25)); q.position.x = s * 0.42; a.add(q); g.add(a); } cena.add(g); return g; });
  ob.fechar(cena);
  return c;
}

/** Um andar do prédio. Cada venda da casa vira um destes. */
export function novoAndar(ob: Obra, i: number): THREE.Group {
  ob.fechar(); const g = new THREE.Group(); const parede = ['#fbf1e4', '#f3e3da', '#ece6ea', '#e9eef0'][Math.floor(i / 3) % 4];
  // cada andar vira uma malha só (obra.ts), em vez de vinte caixas soltas
  const p = (cor: string, x: number, y: number, z: number, w: number, h: number, d: number, b = 0) => { ob.cx(cor, x, y - h / 2, z, w, h, d, { brilho: b, dura: true }); };
  p('#c9674f', 0, 0.08, 0, 9.4, 0.18, 7.4); p(parede, 0, 0.68, 0, 8.6, 1.04, 6.6);
  for (let j = 0; j < 4; j++) { const acesa = (i * 3 + j * 5) % 4 !== 0; const x = -3.1 + j * 2.07; p(acesa ? '#ffe2a0' : '#7f9fd0', x, 0.68, 3.31, 1.25, 0.66, 0.05, acesa ? 0.9 : 0.05); p('#fffaf0', x, 0.24, 3.62, 1.6, 0.3, 0.07); p('#ffd9e2', x, 0.12, 3.5, 1.6, 0.08, 0.42); if ((i + j) % 3 === 0) p('#4fb866', x + 0.5, 0.44, 3.5, 0.4, 0.2, 0.2); }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) p((i + j) % 3 ? '#ffe2a0' : '#7f9fd0', s * 4.31, 0.68, -2 + j * 2, 0.05, 0.6, 1.0, (i + j) % 3 ? 0.9 : 0.05);
  ob.fechar(g); g.position.y = 0.2 + i * 1.2;
  return g;
}
/** Cada empreendimento é uma ilha. A ponte até ela ganha uma tábua por unidade vendida: cheia = vendeu tudo. */
export function montarIlhas(ob: Obra, cena: THREE.Object3D, g: THREE.Group, lista: PredioRegiao[], onde: [number, number][]) {
  g.children.slice().forEach((o) => { g.remove(o); }); ob.fechar(cena);
  lista.slice(0, onde.length).forEach((l, i) => {
    const [x, z] = onde[i]; const parede = ['#efe3d2', '#e3e8ea', '#ecdcd6'][i % 3]; const andares = 6 + (i % 3) * 2;
    ob.cil('#ecd9b4', x, -0.7, z, 5.4, 0.95); ob.cil('#9bb878', x, 0.1, z, 4.3, 0.34); for (let a = 0; a < andares; a++) { ob.cx(parede, x, 0.44 + a * 0.86, z, 3.4, 0.7, 2.7); ob.cx('#ffe6b0', x, 0.58 + a * 0.86, z + 1.36, 2.9, 0.4, 0.05, { brilho: 0.55 }); ob.cx('#c9674f', x, 1.12 + a * 0.86, z, 3.7, 0.12, 3.0); }
    ob.arvore(x - 3.0, z + 1.6, 0.8); ob.coqueiro(x + 2.9, z + 1.8, 0.8);
    const de = 48.6; const n = 26; const cheias = Math.round(n * fracaoVendida(l)); for (let k = 0; k < n; k++) { const px = de + ((x - 5 - de) * k) / (n - 1); if (k < cheias) ob.cx(k % 2 ? '#c79a6b' : '#b98a5c', px, 0.16, z, ((x - 5 - de) / n) * 0.9, 0.11, 1.9); if (k % 5 === 0) for (const s of [-1, 1]) ob.cil('#8a6a4c', px, -1.1, z + s * 0.95, 0.1, k < cheias ? 2.05 : 1.35); }
    if (cheias < n) ob.bola('#ff7a5c', de + ((x - 5 - de) * cheias) / (n - 1), 0.4, z, 0.42, 0.42, 0.42, { brilho: 0.9 });
  });
  ob.fechar(g);
}
export const LIMITE_MUNDO = MUNDO;
