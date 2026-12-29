/** O que tem dentro de cada sala. Só desenho: nenhuma regra mora aqui. */
import * as THREE from 'three';
import { suave, type Obra } from './obra';
import { FONTE, painel, textura } from './texturas';
import type { Sala, SalaId } from './salas';

const N = Math.PI;
const CREME = '#f3f2ef'; // reboco branco moderno (antes creme)
/** aço preto fosco dos pilares e frisos, e o vidro das divisórias */
const ACO = '#2b2f36'; const VIDRO = '#cfe6ee';
const ESCURO = '#2d2440';
type G = CanvasRenderingContext2D;

const quadro = (w: number, h: number, t: THREE.Texture, aceso = true) =>
  new THREE.Mesh(new THREE.PlaneGeometry(w, h), aceso ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshLambertMaterial({ map: t }));
const texto = (g: G, t: string, x: number, y: number, px: number, cor: string, al: CanvasTextAlign = 'left') => { g.font = `700 ${px}px ${FONTE}`; g.fillStyle = cor; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };

/** Letreiro de cada sala: placa de metal escuro, letra acesa e um filete na cor da sala */
export function letreiro(nome: string, cor: string, largMax: number): THREE.Mesh {
  const med = document.createElement('canvas').getContext('2d')!; med.font = `700 92px ${FONTE}`;
  const w = Math.ceil(med.measureText(nome).width + 120); const h = 150;
  const t = painel(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#363941'); gr.addColorStop(1, '#22242a'); g.fillStyle = gr; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = cor; g.beginPath(); g.roundRect(34, h - 25, w - 68, 7, 4); g.fill();
    g.shadowColor = '#ffe2b0'; g.shadowBlur = 16; texto(g, nome, w / 2, h / 2 - 2, 88, '#fff8ea', 'center');
  });
  const alt = Math.min(1.05, (largMax * h) / w);
  const m = new THREE.Mesh(new THREE.PlaneGeometry((alt * w) / h, alt), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  m.renderOrder = 2;
  return m;
}

/** O material da parede do fundo: [textura, metros que ela cobre] */
const PAPEL: Partial<Record<SalaId, [string, number]>> = { ligacao: ['ripado', 2.6], trofeus: ['ripado', 2.6], coworking: ['ripado', 2.6], reuniao: ['ripado', 2.2], reuniao2: ['ripado', 2.2], gerencia: ['ripado', 2.6], war: ['tijolo', 2.4], locacao: ['tijolo', 2.4], vitrine: ['concreto', 3], cofre: ['concreto', 3], academia: ['concreto', 3], maquinas: ['concreto', 3], cozinha: ['azulejo', 1.7] };

/** Piso + paredes. Devolve o grupo das paredes, que abaixa quando atrapalha a visão. */
export function montarCasca(ob: Obra, cena: THREE.Object3D, s: Sala): THREE.Group {
  const { x, z, w, d } = s; const fundo = z - d / 2;
  const [tipo, cor] = s.piso;
  const t = textura(tipo, w / 4, d / 4);
  const chao = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), ob.leve ? new THREE.MeshLambertMaterial({ color: suave(cor), map: t }) : new THREE.MeshStandardMaterial({ color: suave(cor), map: t, bumpMap: t, bumpScale: tipo === 'carpete' ? 1.4 : 2.2, roughness: tipo === 'ladrilho' || tipo === 'metal' ? 0.34 : tipo === 'madeira' ? 0.52 : 0.9 }));
  chao.position.set(x, 0.0, z); chao.receiveShadow = !ob.leve; cena.add(chao);
  const g = new THREE.Group(); cena.add(g);
  const placa = letreiro(s.nome, s.cor, w - 0.6);
  if (s.aberta) {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (s.id !== 'churrasco' && s.id !== 'captacao' && s.id !== 'quiosque' && s.id !== 'roleta') ob.cx(s.cor, x + dx * (w / 2 - 0.12), 0.02, z + dz * (d / 2 - 0.12), 0.34, 0.2, 0.34);
    ob.fechar(g); if (s.id === 'captacao') { placa.scale.setScalar(0.8); placa.position.set(x + 2.1, 2.95, z + 1.5); } else if (s.id === 'quiosque') { placa.scale.setScalar(0.85); placa.position.set(x, 3.05, z + 0.62); } else placa.position.set(x, 3.75, fundo + 0.2); g.add(placa);
    return g;
  }
  const H = 3;
  // Pavilhão moderno: parede do fundo em reboco branco (papel de parede por dentro), marquise fina
  // com friso de aço, divisória de vidro dos lados e pilar de aço fino na frente. A frente fica livre
  // de propósito: uma viga ali passaria na frente da cabeça do boneco, vista da câmera.
  // o que fica lá em cima (marquise, friso, LED e as vigas) some quando a parede abaixa: abaixado, virava uma placa na frente da câmera
  ob.cx(CREME, x, H, fundo + 0.18, w + 0.7, 0.14, 0.86, { dura: true });
  ob.cx(ACO, x, H - 0.01, fundo + 0.62, w + 0.7, 0.17, 0.05, { dura: true });
  ob.cx(s.cor, x, H - 0.05, fundo + 0.56, w - 0.3, 0.04, 0.05, { brilho: 1.5, dura: true });
  for (const l of [-1, 1]) ob.cx(ACO, x + l * (w / 2 + 0.05), H + 0.03, z + 0.05, 0.09, 0.09, d - 0.1, { dura: true });
  ob.fechar(g, true);
  ob.cx(CREME, x, 0, fundo - 0.1, w + 0.5, H, 0.24, { dura: true, solido: true });
  ob.cx(s.parede, x, 0.06, fundo + 0.05, w, H - 0.08, 0.1, { dura: true });
  ob.cx(CREME, x, 0.06, fundo + 0.12, w, 0.16, 0.05, { dura: true });
  for (const l of [-1, 1]) {
    const px = x + l * (w / 2 + 0.05);
    ob.bloquear(px + l * 0.06, z, 0.2, d);
    ob.cx(ACO, px, 0, z, 0.13, 0.12, d, { dura: true });
    ob.cx(VIDRO, px, 0.12, z, 0.04, 1.02, d - 0.16, { dura: true, vidro: true });
    ob.cx(ACO, px, 1.14, z, 0.09, 0.05, d, { dura: true });
    ob.cx(ACO, px, 0, z + d / 2 - 0.07, 0.12, H + 0.15, 0.12, { dura: true, solido: true });
    ob.cx('#ffe3b4', px, 0.02, z + d / 2 + 0.16, 0.18, 0.04, 0.18, { brilho: 1.3, dura: true });
  }
  ob.fechar(g);
  const [tp, m] = PAPEL[s.id] || ['reboco', 4]; const tex = textura(tp, w / m, H / m); const corP = suave(s.parede); const papel = new THREE.Mesh(new THREE.PlaneGeometry(w, H - 0.1), ob.leve ? new THREE.MeshLambertMaterial({ color: corP, map: tex, emissive: corP, emissiveIntensity: 0.12 }) : new THREE.MeshStandardMaterial({ color: corP, map: tex, bumpMap: tex, bumpScale: tp === 'reboco' ? 1.2 : 3, roughness: tp === 'azulejo' ? 0.28 : 0.82, emissive: corP, emissiveIntensity: 0.07 }));
  papel.position.set(x, H / 2 + 0.05, fundo + 0.107); papel.receiveShadow = !ob.leve; g.add(papel);
  placa.position.set(x, H + 0.62, fundo + 0.24); placa.userData.some = true; g.add(placa);
  return g;
}

export interface Vivos {
  roleta: THREE.Group;
  /** peças que giram, piscam ou mudam */
  holograma: THREE.Group; torreStand: THREE.Group; brasa: THREE.Mesh; leds: THREE.InstancedMesh; relogio: { tex: THREE.CanvasTexture; g: G }; sino: THREE.Group;
  bolasFunil: THREE.Group; captado: THREE.Group; itens: Map<string, THREE.Object3D>; placaMesa: THREE.Mesh;
}

const vidro = (r: number, h: number) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), new THREE.MeshLambertMaterial({ color: '#dff4ff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));

function predinho(ob: Obra, x: number, y: number, z: number, n: number, cor: string, w = 0.95) {
  for (let i = 0; i < n; i++) { const k = w - (i > n - 3 && n > 4 ? 0.2 : 0); ob.cx(cor, x, y + i * 0.21, z, k, 0.15, k * 0.88); ob.cx('#fff0b8', x, y + 0.145 + i * 0.21, z, k - 0.08, 0.07, k * 0.8, { brilho: 0.75 }); }
  ob.cx('#fffaf0', x, y + n * 0.21, z, w * 0.5, 0.1, w * 0.4);
}
function mesaTrab(ob: Obra, x: number, z: number, cor: string, tela: string, minha = false) {
  ob.cx('#f7e3c8', x, 0.74, z, 2.0, 0.11, 1.0); ob.bloquear(x, z, 2.0, 0.95);
  for (const s of [-1, 1]) ob.cx('#8a5c3a', x + s * 0.84, 0.08, z, 0.13, 0.67, 0.84);
  ob.monitor(x - 0.08, 0.85, z - 0.24, 1.08, 0.62, tela, 1); ob.cx('#fff', x - 0.1, 0.855, z + 0.2, 0.62, 0.035, 0.22); ob.cx(cor, x + 0.68, 0.85, z + 0.12, 0.26, 0.1, 0.32, { brilho: 0.25 }); ob.cx(ESCURO, x + 0.68, 0.95, z + 0.12, 0.09, 0.06, 0.36);
  ob.cil(minha ? '#ffd04a' : '#ff7ab0', x - 0.8, 0.85, z + 0.25, 0.07, 0.15); ob.cadeira(x, z + 0.95, minha ? '#ff3f74' : cor, N);
}

export function mobiliar(ob: Obra, cena: THREE.Object3D, salas: Sala[], paredes: Map<SalaId, THREE.Group>): Vivos {
  const S = Object.fromEntries(salas.map((s) => [s.id, s])) as Record<SalaId, Sala>;
  const naParede = (id: SalaId, m: THREE.Mesh, dx: number, y: number, dz = 0.2) => { const s = S[id]; m.position.set(s.x + dx, y, s.z - s.d / 2 + dz); paredes.get(id)!.add(m); return m; };
  const moldura = (id: SalaId, w: number, h: number, t: THREE.Texture, dx: number, y: number, cor = ESCURO) => { const s = S[id]; const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.09), ob.mat(cor)); f.position.set(s.x + dx, y, s.z - s.d / 2 + 0.15); paredes.get(id)!.add(f); return naParede(id, quadro(w, h, t), dx, y, 0.2); };
  /** Peça alta encostada na parede do fundo: abaixa junto com ela */
  const encostado = (id: SalaId, f: () => void) => { ob.fechar(cena); f(); ob.fechar(paredes.get(id)!); };
  const v = { itens: new Map<string, THREE.Object3D>() } as Vivos;

  { // ── TREINO ──
    const { x, z } = S.treino;
    moldura('treino', 5, 2.05, painel(1000, 410, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0e8f84'); gr.addColorStop(1, '#23418f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      texto(g, 'Treino da semana', 60, 88, 74, '#fff'); texto(g, 'O cliente disse: "tá caro"', 60, 164, 50, '#a8fff0');
      g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(840, 210, 92, 0, 7); g.fill(); g.fillStyle = '#23418f'; g.beginPath(); g.moveTo(812, 160); g.lineTo(812, 260); g.lineTo(896, 210); g.fill();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(60, 330, 620, 14); g.fillStyle = '#ffd04a'; g.fillRect(60, 330, 230, 14);
    }), 0, 1.62);
    for (const [dx, dz] of [[-3.6, 0.1], [-1.9, 0.1], [1.9, 0.1], [3.6, 0.1], [-3.6, 1.9], [-1.9, 1.9], [1.9, 1.9], [3.6, 1.9]]) ob.cadeira(x + dx, z + dz, dz > 1 ? '#ffb020' : '#25d0b8', N);
    encostado('treino', () => { ob.estante(x - 4.75, z - 3.95, 2.1, '#1f6b68'); ob.estante(x + 4.75, z - 3.95, 2.1, '#1f6b68'); });
    ob.cx('#c98650', x + 2.95, 0.08, z - 2.5, 0.95, 1.12, 0.62, { solido: true }); ob.cx('#f7e3c8', x + 2.95, 1.18, z - 2.45, 1.1, 0.08, 0.72, { incl: 0.3 });
    ob.planta(x - 5.3, 0.08, z + 3.6, 1.2, '#ffd04a'); ob.planta(x + 5.3, 0.08, z + 3.6, 1.2, '#ffd04a');
  }
  { // ── LIGAÇÃO ──
    const { x, z, d } = S.ligacao; const fundo = z - d / 2;
    for (const dx of [-6.1, -3.05, 3.05, 6.1]) mesaTrab(ob, x + dx, z - 2, '#ffb020', '#ffe2a0');
    for (const dx of [-6.1, 6.1]) mesaTrab(ob, x + dx, z + 1.8, '#ffb020', '#ffe2a0');
    mesaTrab(ob, x, z + 0.5, '#ff3f5f', '#fff2c8', true);
    ob.cil('#ff3f74', x, 0.085, z + 0.95, 1.75, 0.02); ob.cil('#ffd9a0', x, 0.09, z + 0.95, 1.5, 0.025);
    for (const dx of [-4.6, 4.6]) ob.cx('#ffd9a0', x + dx, 0.08, z - 2, 0.09, 1.35, 1.5);
    ob.planta(x - 7.9, 0.08, z + 3.7, 1.25); ob.planta(x + 7.9, 0.08, z + 3.7, 1.25);
    ob.cx('#fff', x + 7.9, 0.08, z - 3.8, 0.55, 1.15, 0.55, { solido: true }); ob.cil('#8fdcff', x + 7.9, 1.22, z - 3.8, 0.22, 0.5, { brilho: 0.3 });
    ob.fechar(cena);
    for (let i = 0; i < 34; i++) { const h = 0.16 + Math.abs(Math.sin(i * 0.83) * Math.cos(i * 0.31)) * 1.15; ob.cx(i % 5 === 0 ? '#ffffff' : '#ffd04a', x - 5.1 + i * 0.31, 1.62 - h / 2, fundo + 0.16, 0.15, h, 0.06, { brilho: 1.3 }); }
    ob.cx('#ff3f4f', x + 7.1, 1.9, fundo + 0.2, 1.3, 0.55, 0.16, { brilho: 0.9 }); ob.fechar(paredes.get('ligacao')!);
    naParede('ligacao', quadro(1.1, 0.4, painel(220, 80, (g) => { g.fillStyle = '#ff3f4f'; g.fillRect(0, 0, 220, 80); texto(g, 'NO AR', 110, 45, 62, '#fff', 'center'); })), 7.1, 2.17, 0.31);
  }
  { // ── CRM: os tubos do funil ──
    const { x, z } = S.crm; v.bolasFunil = new THREE.Group(); cena.add(v.bolasFunil);
    const etapas: [string, string, number][] = [['Entrada', '#4fb4ff', 26], ['Em contato', '#ffb020', 19], ['Marcados', '#ff62d0', 10], ['Proposta', '#ff3f4f', 5], ['Venda', '#3fe08a', 3]];
    etapas.forEach(([nome, cor, n], i) => {
      const px = x - 5.6 + i * 2.8; const pz = z - 2.6; const alt = 2.15 - i * 0.16; const r = 0.72 - i * 0.05;
      ob.cil(ESCURO, px, 0.08, pz, r + 0.16, 0.42, { solido: true }); ob.cil(cor, px, 0.5, pz, r + 0.1, 0.07, { brilho: 1.1 });
      const t = vidro(r, alt); t.position.set(px, 0.57 + alt / 2, pz); t.renderOrder = 3; cena.add(t);
      ob.cil(ESCURO, px, 0.57 + alt, pz, r + 0.1, 0.16); ob.bola(cor, px, 0.57 + alt + 0.26, pz, 0.3, 0.3, 0.3, { brilho: 0.8 });
      for (let k = 0; k < n; k++) { const a = k * 2.4; const rr = (r - 0.17) * Math.sqrt(((k * 7) % 10) / 10); ob.bola(k % 4 === 0 ? '#fff6ea' : cor, px + Math.cos(a) * rr, 0.72 + Math.floor(k / 5) * 0.25, pz + Math.sin(a) * rr, 0.29); }
      const p = quadro(1.5, 0.36, painel(300, 72, (g) => { g.fillStyle = cor; g.beginPath(); g.roundRect(0, 0, 300, 72, 22); g.fill(); texto(g, nome, 150, 40, 48, '#241c34', 'center'); }));
      p.material = new THREE.MeshBasicMaterial({ map: (p.material as THREE.MeshBasicMaterial).map, transparent: true, toneMapped: false }); p.position.set(px, 0.31, pz + r + 0.24); cena.add(p);
    });
    for (let i = 0; i < 4; i++) ob.cil('#ffd04a', x - 4.2 + i * 2.8, 1.0, z - 2.6, 0.09, 1.25, { deitado: 'x', brilho: 0.4 });
    for (const dx of [-6.1, 6.1]) { ob.cx('#f7e3c8', x + dx, 0.74, z + 1.4, 1.5, 0.1, 0.9, { solido: true }); ob.cx('#8a5c3a', x + dx, 0.08, z + 1.4, 0.9, 0.67, 0.5); ob.monitor(x + dx, 0.84, z + 1.25, 0.95, 0.56, '#ffc2d6', 1); }
    moldura('crm', 8.4, 0.72, painel(1400, 120, (g, w) => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, 120); const cs = ['#4fb4ff', '#ffb020', '#ff62d0', '#ff3f4f', '#3fe08a']; for (let i = 0; i < 28; i++) { g.fillStyle = cs[Math.floor(i / 5.7)]; g.beginPath(); g.roundRect(16 + i * 49, 18 + ((i * 3) % 2) * 44, 42, 36, 8); g.fill(); } }), 0, 2.32, '#8f2f58');
  }
  { // ── WAR ROOM ──
    const { x, z } = S.war;
    ob.cil('#3a1c3a', x, 0.08, z - 0.2, 2.0, 0.74); ob.bloquear(x, z - 0.2, 3.6, 3.6); ob.cil('#ff3f4f', x, 0.82, z - 0.2, 2.08, 0.07, { brilho: 1.4 }); ob.cil('#1d1026', x, 0.89, z - 0.2, 1.92, 0.03, { liso: true });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * N * 2 + 0.52; const px = x + Math.cos(a) * 2.75; const pz = z - 0.2 + Math.sin(a) * 2.75; ob.cil('#ff6b7e', px, 0.5, pz, 0.34, 0.13); ob.cil(ESCURO, px, 0.08, pz, 0.08, 0.44); }
    for (let i = 0; i < 5; i++) ob.cx('#fffaf0', x + Math.cos(i * 1.3) * 1.35, 0.925, z - 0.2 + Math.sin(i * 1.3) * 1.35, 0.4, 0.015, 0.54, { giro: i });
    moldura('war', 6.4, 1.75, painel(1160, 318, (g, w, h) => {
      g.fillStyle = '#26112e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,90,120,.22)'; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(i * 50, 0); g.lineTo(i * 50, h); g.stroke(); } for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 42); g.lineTo(w, i * 42); g.stroke(); }
      g.strokeStyle = '#ff5c7e'; g.lineWidth = 9; g.beginPath(); [288, 270, 276, 226, 240, 172, 184, 96, 60].forEach((y, i) => g.lineTo(60 + i * 128, y)); g.stroke(); g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(60 + 8 * 128, 60, 19, 0, 7); g.fill();
      texto(g, 'Falta pouco', 210, 70, 58, '#fff', 'center'); texto(g, 'VAMOS', 210, 142, 92, '#ffd04a', 'center');
    }), 0, 1.75);
    for (const dx of [-4.8, 4.8]) { ob.cx(ESCURO, x + dx, 0.08, z - 3.8, 1.6, 0.95, 0.7, { solido: true }); ob.cil('#ff3f4f', x + dx, 1.03, z - 3.8, 0.22, 0.4, { brilho: 1.8 }); }
    v.holograma = new THREE.Group(); const hm = new THREE.MeshBasicMaterial({ color: '#ff7f98', transparent: true, opacity: 0.62, wireframe: true, toneMapped: false }); const hc = new THREE.MeshBasicMaterial({ color: '#ff3f5f', transparent: true, opacity: 0.2, toneMapped: false, depthWrite: false });
    for (let i = 0; i < 8; i++) { const k = 1.15 - i * 0.07; for (const m of [hm, hc]) { const q = new THREE.Mesh(new THREE.BoxGeometry(k, 0.2, k), m); q.position.y = i * 0.23; v.holograma.add(q); } }
    v.holograma.position.set(x, 1.15, z - 0.2); cena.add(v.holograma);
  }
  { // ── TROFÉUS ──
    const { x, z } = S.trofeus;
    ob.cx('#d1264a', x, 0.081, z + 1.6, 2.6, 0.02, 5.2, { dura: true });
    const taca = (px: number, y: number, pz: number, t: number, cor: string) => { ob.cil(cor, px, y, pz, 0.26 * t, 0.1 * t, { liso: true }); ob.cil(cor, px, y + 0.1 * t, pz, 0.07 * t, 0.3 * t, { liso: true, brilho: 0.15 }); ob.bola(cor, px, y + 0.62 * t, pz, 0.66 * t, 0.62 * t, 0.66 * t, { liso: true, brilho: 0.22 }); ob.cil(cor, px, y + 0.66 * t, pz, 0.36 * t, 0.24 * t, { liso: true, brilho: 0.22 }); for (const s of [-1, 1]) ob.cx(cor, px + s * 0.42 * t, y + 0.55 * t, pz, 0.08 * t, 0.34 * t, 0.08 * t, { liso: true }); };
    ([[0, 1.3, '#ffd04a', '1º', 1.25], [-2.05, 0.92, '#dfe6f2', '2º', 1], [2.05, 0.64, '#e2955a', '3º', 0.9]] as [number, number, string, string, number][]).forEach(([dx, h, cor, n, t]) => {
      ob.cx('#fff3e4', x + dx, 0.08, z - 1.9, 1.9, h, 1.6, { solido: true }); ob.cx(cor, x + dx, 0.08 + h, z - 1.9, 1.98, 0.09, 1.68, { brilho: 0.5 }); taca(x + dx, 0.17 + h, z - 1.9, t, cor);
      const p = quadro(0.9, 0.5, painel(180, 100, (g) => { g.fillStyle = '#fff3e4'; g.fillRect(0, 0, 180, 100); texto(g, n, 90, 56, 92, '#b0561e', 'center'); }), false); p.position.set(x + dx, 0.08 + h / 2, z - 1.08); cena.add(p);
    });
    for (const s of [-1, 1]) { ob.cx('#6e4422', x + s * 5.1, 0.08, z - 0.9, 1.0, 1.15, 4.2, { solido: true }); for (let i = 0; i < 4; i++) taca(x + s * 5.1, 1.23, z - 2.5 + i * 1.08, 0.55, i % 2 ? '#ffd04a' : '#dfe6f2'); }
    moldura('trofeus', 5.6, 0.8, painel(1000, 142, (g, w, h) => { g.fillStyle = '#8f1d3f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffd04a' : '#ffe9a8'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -N / 2 + (k * N) / 5; const r = k % 2 ? 15 : 34; g.lineTo(60 + i * 80 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.fill(); } }), 0, 2.36, '#6e4422');
  }
  { // ── AGENDA: calendário gigante e relógio ──
    const { x, z } = S.agenda;
    ob.cx('#fffaf0', x + 0.9, 0.55, z - 1.35, 4.6, 2.7, 0.22, { incl: -0.16 }); ob.cx('#ff6b4a', x + 0.9, 3.0, z - 1.6, 4.7, 0.42, 0.3, { incl: -0.16 }); ob.bloquear(x + 0.9, z - 1.4, 4.7, 0.9);
    for (const dx of [-0.8, 2.6]) ob.cx('#8a5c3a', x + dx, 0.05, z - 1.75, 0.2, 1.6, 0.2);
    for (let i = 0; i < 5; i++) ob.cil(ESCURO, x - 0.8 + i * 0.85, 3.2, z - 1.55, 0.06, 0.45);
    const hojeD = new Date(); const dia = hojeD.getDate(); const prim = new Date(hojeD.getFullYear(), hojeD.getMonth(), 1).getDay(); const dias = new Date(hojeD.getFullYear(), hojeD.getMonth() + 1, 0).getDate();
    const cal = quadro(4.3, 2.3, painel(860, 460, (g, w, h) => {
      g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); const mes = hojeD.toLocaleDateString('pt-BR', { month: 'long' }); texto(g, mes[0].toUpperCase() + mes.slice(1), 34, 48, 62, '#d1264a');
      for (let i = 0; i < dias; i++) { const c = (i + prim) % 7; const l = Math.floor((i + prim) / 7); const px = 36 + c * 115; const py = 92 + l * 60; const h1 = i + 1 === dia; g.fillStyle = h1 ? '#ff3f5f' : c === 0 || c === 6 ? '#ffe3d3' : '#f1ebff'; g.beginPath(); g.roundRect(px, py, 104, 52, 12); g.fill(); texto(g, String(i + 1), px + 52, py + 30, 40, h1 ? '#fff' : '#4a3a66', 'center'); }
    }), false); cal.position.set(x + 0.9, 1.78, z - 1.17); cal.rotation.x = -0.16; cena.add(cal);
    ob.cil('#fff3e4', x - 3.1, 0.05, z - 1.3, 0.42, 3.0, { solido: true }); ob.cil('#ff9a6b', x - 3.1, 0.05, z - 1.3, 0.62, 0.35); ob.cil('#ff9a6b', x - 3.1, 3.05, z - 1.3, 0.62, 0.2); ob.cil(ESCURO, x - 3.1, 4.0, z - 1.3, 0.86, 0.36, { deitado: 'z' });
    const c = document.createElement('canvas'); c.width = c.height = 200; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; v.relogio = { tex, g: c.getContext('2d')! };
    const mos = new THREE.Mesh(new THREE.CircleGeometry(0.76, 32), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); mos.position.set(x - 3.1, 4.0, z - 1.1); cena.add(mos);
    for (const dx of [-2.6, 2.8]) { ob.cx('#c98650', x + dx, 0.42, z + 2.5, 1.9, 0.1, 0.55); for (const s of [-1, 1]) ob.cx(ESCURO, x + dx + s * 0.7, 0.05, z + 2.5, 0.12, 0.38, 0.45); ob.bloquear(x + dx, z + 2.5, 1.9, 0.55); }
  }
  { // ── RECEPÇÃO ──
    const { x, z, d } = S.recepcao; const fundo = z - d / 2;
    ob.cil('#ff9cc4', x, 0.082, z + 0.8, 3.9, 0.02); ob.cil('#fff3f8', x, 0.086, z + 0.8, 3.45, 0.02); ob.cil('#ff9cc4', x, 0.09, z + 0.8, 1.5, 0.02);
    for (let i = 0; i <= 10; i++) { const a = -0.25 + (i / 10) * (N + 0.5); const px = x + Math.cos(a) * 2.75; const pz = z - 1.1 + Math.sin(a) * 1.95; const g = -a + N / 2; ob.cx('#fff3e4', px, 0.08, pz, 1.02, 0.95, 0.52, { giro: g }); ob.cx('#ff4d8d', px, 1.03, pz, 1.08, 0.09, 0.66, { giro: g, brilho: 0.35 }); ob.cx('#ff7ab0', px, 0.32, pz, 0.98, 0.09, 0.56, { giro: g, brilho: 1.1 }); }
    ob.bloquear(x, z - 0.35, 5.9, 2.5);
    ob.monitor(x + 1.35, 1.12, z + 0.35, 0.7, 0.44, '#ffc2d6', 0.9); ob.planta(x - 1.6, 1.12, z + 0.28, 0.5, '#ffd04a'); ob.bola('#ffd04a', x + 0.55, 1.2, z + 0.85, 0.24, 0.17, 0.24, { liso: true, brilho: 0.3 });
    // pórtico (abaixa junto com a placa)
    ob.fechar(cena);
    for (const s of [-1, 1]) { ob.cx('#fff3e4', x + s * 5.2, 0, fundo + 0.2, 0.5, 3.7, 0.5, { solido: true }); ob.cx('#ff4d8d', x + s * 5.2, 0, fundo + 0.2, 0.66, 0.35, 0.66); }
    ob.cx('#fff3e4', x, 3.15, fundo + 0.1, 10.9, 0.4, 0.42); ob.fechar(paredes.get('recepcao')!);
    // sofás
    ob.cx('#8f6be0', x - 5.4, 0.1, z + 1.7, 1.1, 0.45, 3.0, { solido: true }); ob.cx('#7a55cf', x - 5.85, 0.1, z + 1.7, 0.35, 1.0, 3.0); for (const dz of [-0.75, 0.75]) { ob.cx('#a88bf0', x - 5.3, 0.52, z + 1.7 + dz, 0.95, 0.16, 1.35); ob.sentavel(x - 5.2, z + 1.7 + dz, Math.PI / 2); }
    ob.cil('#f7e3c8', x - 3.75, 0.1, z + 2.4, 0.48, 0.42, { solido: true }); ob.planta(x - 5.5, 0.08, z - 0.6, 1.1, '#ff4d8d');
    // totem "meu dia"
    ob.cx(ESCURO, x + 3.3, 0.08, z + 1.05, 0.9, 0.2, 0.6); ob.bloquear(x + 3.3, z + 1.05, 1.1, 0.6); ob.cx(ESCURO, x + 3.3, 0.2, z + 1.0, 1.25, 1.9, 0.16, { incl: -0.12 });
    const tot = quadro(1.1, 1.72, painel(330, 516, (g, w, h) => { g.fillStyle = '#2f333d'; g.fillRect(0, 0, w, h); texto(g, 'Meu dia', w / 2, 56, 62, '#fff', 'center'); ['#f5c451', '#f3eee4', '#f3eee4'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.roundRect(26, 104 + i * 128, w - 52, 108, 22); g.fill(); g.fillStyle = '#3a3f4b'; g.beginPath(); g.roundRect(52, 136 + i * 128, 44, 44, 12); g.fill(); g.fillStyle = 'rgba(58,63,75,.5)'; g.fillRect(118, 140 + i * 128, 150 - i * 24, 14); g.fillRect(118, 166 + i * 128, 100, 12); }); })); tot.position.set(x + 3.3, 1.16, z + 1.1); tot.rotation.x = -0.12; cena.add(tot);
    ob.planta(x + 5.6, 0.08, z + 0.4, 1.2, '#ff4d8d');
  }
  { // ── STAND DO LANÇAMENTO ──
    const { x, z } = S.stand;
    ob.cil('#fff3e4', x, 0.05, z - 0.4, 1.9, 0.35); ob.bloquear(x, z - 0.4, 3.4, 3.4); ob.cil('#ff62d0', x, 0.4, z - 0.4, 1.95, 0.07, { brilho: 1.3 }); ob.cil('#ffd9f3', x, 0.47, z - 0.4, 1.8, 0.05);
    v.torreStand = new THREE.Group(); const tq = new Map<string, THREE.Material>(); const m = (c: string, b = 0) => { const k = c + b; if (!tq.has(k)) tq.set(k, ob.mat(c, b)); return tq.get(k)!; };
    for (let i = 0; i < 11; i++) { const k = 1.35 - (i > 8 ? 0.35 : 0); const a = new THREE.Mesh(new THREE.BoxGeometry(k, 0.14, k * 0.8), m('#fff6ea')); a.position.y = i * 0.22; const b = new THREE.Mesh(new THREE.BoxGeometry(k - 0.12, 0.1, k * 0.8 - 0.12), m('#ffe6bd', 0.8)); b.position.y = 0.11 + i * 0.22; a.castShadow = !ob.leve; v.torreStand.add(a, b); }
    v.torreStand.position.set(x, 0.6, z - 0.4); cena.add(v.torreStand);
    const cb = ['#e8dfd0', '#c9a468', '#f4f0e8', '#b79f86', '#93a083'];
    for (let i = 0; i <= 26; i++) { const a = (i / 26) * N; for (let k = 0; k < 2; k++) { const j = i * 2 + k; ob.bola(cb[j % 5], x + Math.cos(a) * (3.7 + k * 0.28) + Math.sin(j * 3.1) * 0.12, 0.2 + Math.sin(a) * 3.0 + Math.cos(j * 1.7) * 0.1, z - 2.55 + Math.sin(j * 2.3) * 0.16, 0.5 + (j % 3) * 0.08, 0.56 + (j % 3) * 0.08, undefined, { liso: true }); } }
    for (const s of [-1, 1]) ob.bloquear(x + s * 3.8, z - 2.55, 0.8, 0.8);
    for (const dx of [-3.3, 3.3]) { ob.cil('#ff62d0', x + dx, 0.05, z + 0.4, 0.42, 0.95, { solido: true }); ob.cil('#fffaf0', x + dx, 1.0, z + 0.4, 0.58, 0.07); for (let i = 0; i < 3; i++) ob.cx(['#ffd04a', '#fff', '#ff9ae2'][i], x + dx - 0.2 + i * 0.2, 1.07, z + 0.4, 0.17, 0.02 + i * 0.02, 0.3, { giro: i * 0.4 }); }
  }
  { // ── VITRINE ──
    const { x, z } = S.vitrine;
    const ped = (dx: number) => { ob.cx('#fffaf0', x + dx, 0.08, z - 2.1, 1.75, 0.82, 1.6, { solido: true }); ob.cx('#4fb4ff', x + dx, 0.9, z - 2.1, 1.82, 0.06, 1.67, { brilho: 1 }); ob.cx('#8fd16b', x + dx, 0.96, z - 2.1, 1.62, 0.05, 1.46); };
    ([[-4.6, '#ff9ab8', 5], [-1.55, '#a8dcff', 8], [1.55, '#ffd98a', 4]] as [number, string, number][]).forEach(([dx, cor, n]) => { ped(dx); predinho(ob, x + dx - 0.12, 1.01, z - 2.15, n, cor); for (let i = 0; i < 3; i++) ob.folha('#4fb866', x + dx + 0.62, 1.12, z - 2.6 + i * 0.45, 0.24, 0.3, 0.24); ob.cx('#8ee3ff', x + dx - 0.1, 1.0, z - 1.55, 0.75, 0.03, 0.3, { brilho: 0.5 }); });
    ped(4.6);
    v.captado = new THREE.Group(); const casa = (w: number, h: number, d: number, y: number, c: string, b = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ob.mat(c, b)); q.position.y = y; q.castShadow = !ob.leve; v.captado.add(q); return q; };
    casa(0.95, 0.5, 0.75, 0.25, '#fff6ea'); casa(0.2, 0.32, 0.03, 0.16, '#ff6b4a').position.z = 0.38; casa(0.22, 0.2, 0.03, 0.3, '#fff0b8', 1).position.set(0.3, 0.3, 0.38); const te = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.45, 4), ob.mat('#ff6b4a')); te.position.y = 0.72; te.rotation.y = N / 4; te.scale.z = 0.85; v.captado.add(te); v.captado.position.set(x + 4.6, 1.01, z - 2.1); v.captado.visible = false; cena.add(v.captado);
    // sofá e mesinha
    ob.cx('#ffb020', x - 4.4, 0.1, z + 2.9, 2.6, 0.45, 1.0, { solido: true }); ob.cx('#e8950a', x - 4.4, 0.1, z + 3.35, 2.6, 0.95, 0.3); for (const dx of [-0.65, 0.65]) ob.sentavel(x - 4.4 + dx, z + 2.8, Math.PI); ob.cil('#fffaf0', x - 4.4, 0.1, z + 1.75, 0.55, 0.4); ob.cil('#4fb4ff', x - 4.4, 0.5, z + 1.75, 0.6, 0.05);
    ob.planta(x + 5.7, 0.08, z + 3.4, 1.35, '#ffb020');
    const foto = (dx: number, i: number) => moldura('vitrine', 2.3, 1.05, painel(460, 210, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, ['#6ec8ff', '#ffb27a', '#7ad7ff'][i]); gr.addColorStop(1, ['#e3f6ff', '#ffe9c2', '#fff'][i]); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#2fa8dc'; g.fillRect(0, h * 0.72, w, h); g.fillStyle = '#f6dfae'; g.fillRect(0, h * 0.88, w, h); g.fillStyle = ['#fff', '#ff8fab', '#ffd98a'][i]; for (let k = 0; k < 4; k++) g.fillRect(70 + k * 92, 40 + ((k * 37 + i * 20) % 60), 62, 130); g.fillStyle = 'rgba(40,60,120,.35)'; for (let k = 0; k < 4; k++) for (let y = 0; y < 5; y++) g.fillRect(80 + k * 92, 104 + y * 14 + ((k * 7) % 10), 42, 6); }), dx, 2.12, '#fffaf0');
    foto(-4.1, 0); foto(0, 1); foto(4.1, 2);
  }
  { // ── MINHA SALA ──
    const { x, z } = S.mesa; v.placaMesa = moldura('mesa', 2.3, 0.5, painel(460, 100, (g, w, h) => { g.fillStyle = '#ffd04a'; g.fillRect(0, 0, w, h); }), -3.0, 2.72, '#fff3e4');
    ob.cil('#d6bfff', x, 0.082, z + 0.2, 3.1, 0.02); ob.cil('#f1e6ff', x, 0.086, z + 0.2, 2.75, 0.02);
    ob.cx('#fff3e4', x, 0.76, z - 1.05, 4.0, 0.13, 1.35); ob.bloquear(x, z - 1.05, 4.0, 1.25); for (const s of [-1, 1]) ob.cx('#7a55cf', x + s * 1.6, 0.08, z - 1.05, 0.5, 0.68, 1.1);
    ob.monitor(x, 0.89, z - 1.4, 1.55, 0.86, '#e3d2ff', 0.9); ob.cx('#fff', x, 0.895, z - 0.75, 0.8, 0.04, 0.27); ob.cadeira(x, z, '#ff3f74', N);
    encostado('mesa', () => { ob.estante(x - 4.2, z - 3.75, 2.0, '#6d4bbf'); ob.cx('#c98650', x + 4.5, 0.08, z - 3.3, 1.3, 2.35, 1.0, { solido: true }); ob.cx('#e0a56b', x + 4.5, 0.2, z - 2.78, 0.6, 2.1, 0.06); ob.bola('#ffd04a', x + 4.28, 1.2, z - 2.72, 0.09); });
    ob.cx('#4fb4ff', x - 4.2, 0.1, z + 2.7, 2.2, 0.42, 1.1, { solido: true }); ob.cx('#2f8fdc', x - 4.2, 0.1, z + 3.2, 2.2, 0.85, 0.28);
    ob.cil(ESCURO, x + 4.6, 0.08, z + 2.8, 0.26, 0.06); ob.cil(ESCURO, x + 4.6, 0.1, z + 2.8, 0.035, 1.85); ob.cone('#ffe2a0', x + 4.6, 1.75, z + 2.8, 0.36, 0.42, { brilho: 1.3 });
    moldura('mesa', 2.7, 1.25, painel(540, 250, (g, w, h) => { g.fillStyle = '#d9a56b'; g.fillRect(0, 0, w, h); const cs = ['#ffd04a', '#ff9ab8', '#a8dcff', '#a6f0c4']; for (let i = 0; i < 11; i++) { g.save(); g.translate(62 + (i % 6) * 84, 66 + Math.floor(i / 6) * 112); g.rotate(((i * 37) % 11 - 5) / 40); g.fillStyle = cs[i % 4]; g.fillRect(-34, -34, 68, 68); g.fillStyle = 'rgba(0,0,0,.3)'; for (let k = 0; k < 3; k++) g.fillRect(-22, -14 + k * 14, 44 - k * 9, 4); g.restore(); } }), 0, 2.0, '#8a5c3a');
  }
  { // ── COFRE ──
    const { x, z, d } = S.cofre; const fundo = z - d / 2; const gp = paredes.get('cofre')!;
    ob.fechar(cena);
    ob.cil('#8fa6b0', x, 1.55, fundo + 0.3, 1.36, 0.36, { deitado: 'z', liso: true }); ob.cil('#c8d6dc', x, 1.55, fundo + 0.42, 1.12, 0.3, { deitado: 'z', liso: true }); ob.cil('#3fe08a', x, 1.55, fundo + 0.56, 0.86, 0.06, { deitado: 'z', brilho: 0.9 }); ob.cil('#8fa6b0', x, 1.55, fundo + 0.62, 0.62, 0.1, { deitado: 'z', liso: true });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * N * 2; ob.bola('#ffd04a', x + Math.cos(a) * 1.24, 1.55 + Math.sin(a) * 1.24, fundo + 0.5, 0.17, 0.17, 0.17, { liso: true }); }
    for (let i = 0; i < 3; i++) ob.cx('#ffd04a', x, 1.51, fundo + 0.72, 1.15, 0.09, 0.09, { tomba: (i * N) / 3, liso: true });
    ob.fechar(gp);
    const barra = (px: number, y: number, pz: number, g = 0) => ob.cx('#ffc93c', px, y, pz, 0.5, 0.2, 0.86, { liso: true, brilho: 0.18, giro: g });
    for (let y = 0; y < 3; y++) for (let i = 0; i < 4 - y; i++) barra(x - 4.1 + i * 0.54 + y * 0.27, 0.08 + y * 0.21, z - 2.6); ob.bloquear(x - 3.3, z - 2.6, 2.3, 1.0);
    for (const [dx, dz, n] of [[3, -2.8, 9], [3.6, -2.6, 13], [4.2, -2.9, 6], [3.3, -2.1, 5], [4.0, -2.1, 8]] as [number, number, number][]) for (let i = 0; i < n; i++) ob.cil(i % 2 ? '#ffc93c' : '#ffdf7a', x + dx, 0.08 + i * 0.085, z + dz, 0.27, 0.08, { liso: true, brilho: 0.15 }); ob.bloquear(x + 3.6, z - 2.5, 1.9, 1.4);
    ob.cx('#fffaf0', x, 0.08, z - 1.35, 2.2, 0.95, 0.7, { solido: true }); ob.cx('#3fe08a', x, 1.03, z - 1.35, 2.3, 0.08, 0.8, { brilho: 0.7 });
    ob.planta(x - 4.7, 0.08, z + 3.2, 1.2, '#ffd04a');
  }
  { // ── CALCULADORA GIGANTE ──
    const { x, z, d } = S.calculadora; const fundo = z - d / 2;
    ob.fechar(cena);
    ob.cx('#2d3a5c', x, 0.1, fundo + 0.45, 6.4, 2.75, 0.62); const teclas = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', ',', '%', '='];
    teclas.forEach((t, i) => { const op = i % 4 === 3; ob.cx(op ? '#ff8a3d' : t === '%' ? '#4fe0ea' : '#fffaf0', x + 0.35 + (i % 4) * 0.72, 1.95 - Math.floor(i / 4) * 0.5, fundo + 0.8, 0.6, 0.4, 0.16, op ? { brilho: 0.2 } : {}); });
    ob.fechar(paredes.get('calculadora')!);
    naParede('calculadora', quadro(2.5, 0.95, painel(500, 190, (g, w, h) => { g.fillStyle = '#c9f7d9'; g.fillRect(0, 0, w, h); texto(g, 'parcela', 24, 40, 40, '#3c7a5a'); texto(g, 'R$ 1.940', w - 24, 122, 104, '#173a2a', 'right'); })), -1.65, 2.1, 0.78);
    naParede('calculadora', quadro(2.5, 0.98, painel(500, 196, (g, w, h) => { g.fillStyle = '#2d3a5c'; g.fillRect(0, 0, w, h); [['#ff8a3d', 0.34], ['#ffd04a', 0.78], ['#4fe0ea', 0.55]].forEach(([c, k], i) => { g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(16, 18 + i * 58, w - 32, 38, 19); g.fill(); g.fillStyle = c as string; g.beginPath(); g.roundRect(16, 18 + i * 58, (w - 32) * (k as number), 38, 19); g.fill(); }); })), -1.65, 0.92, 0.78);
    teclas.forEach((t, i) => { const op = i % 4 === 3; naParede('calculadora', quadro(0.5, 0.34, painel(100, 68, (g) => { g.fillStyle = op ? '#ff8a3d' : t === '%' ? '#4fe0ea' : '#fffaf0'; g.fillRect(0, 0, 100, 68); texto(g, t, 50, 38, 58, op ? '#fff' : '#2d3a5c', 'center'); }), false), 0.35 + (i % 4) * 0.72, 2.15 - Math.floor(i / 4) * 0.5, 0.885); });
    ob.cx('#ffd04a', x - 4.9, 0.3, z - 0.6, 0.34, 0.34, 3.6, { solido: true }); ob.cone('#ffe2c0', x - 4.9, 0.3, z + 1.35, 0.19, 0.3, { incl: N / 2 }); ob.cx('#ff7ab0', x - 4.9, 0.3, z - 2.5, 0.36, 0.36, 0.3);
    ob.cx('#fffaf0', x + 4.6, 0.08, z - 1.6, 1.9, 0.82, 1.3, { solido: true }); for (let i = 0; i < 3; i++) ob.cx(['#ff8a3d', '#4fe0ea', '#ffd04a'][i], x + 4.1 + i * 0.5, 0.9, z - 1.6, 0.36, 0.4 + i * 0.32, 0.5); ob.planta(x + 5.1, 0.08, z + 3.2, 1.2, '#ff8a3d');
  }
  { // ── LOCAÇÃO ──
    const { x, z, d } = S.locacao; const fundo = z - d / 2;
    ob.fechar(cena);
    ob.cx('#8a5c3a', x, 0.95, fundo + 0.16, 6.2, 1.55, 0.12);
    for (let i = 0; i < 16; i++) { const px = x - 2.75 + (i % 8) * 0.785; const py = 2.2 - Math.floor(i / 8) * 0.74; const cor = ['#ffd04a', '#dfe6f2', '#ff9a6b'][i % 3]; ob.bola(cor, px, py, fundo + 0.28, 0.24, 0.24, 0.08, { liso: true }); ob.cx(cor, px, py - 0.42, fundo + 0.28, 0.07, 0.34, 0.05, { liso: true }); ob.cx(cor, px + 0.07, py - 0.4, fundo + 0.28, 0.1, 0.06, 0.05); }
    ob.fechar(paredes.get('locacao')!);
    ob.cx('#fff3e4', x, 0.08, z - 1.0, 5.2, 0.95, 0.8, { solido: true }); ob.cx('#ff9a3d', x, 1.03, z - 1.0, 5.35, 0.1, 0.95); ob.monitor(x + 1.6, 1.13, z - 1.15, 0.8, 0.5, '#ffe2a0');
    const casinha = (px: number, pz: number, c: string, t: number) => { ob.cx(c, px, 0.08, pz, 1.2 * t, 0.85 * t, 1.05 * t, { solido: true }); ob.cone('#d1464a', px, 0.08 + 0.85 * t, pz, 1.0 * t, 0.7 * t, { giro: N / 4 }); ob.cx('#7a4a2e', px, 0.08, pz + 0.53 * t, 0.3 * t, 0.5 * t, 0.05); ob.cx('#fff0b8', px + 0.36 * t, 0.42 * t, pz + 0.53 * t, 0.24 * t, 0.24 * t, 0.05, { brilho: 0.9 }); };
    casinha(x - 4.3, z + 2.2, '#a8dcff', 0.95); casinha(x + 4.3, z + 2.3, '#a6f0c4', 0.85);
    ob.cx('#8a5c3a', x + 2.6, 0.08, z + 3.2, 0.1, 1.3, 0.1); ob.cx('#ff3f5f', x + 2.6, 0.95, z + 3.24, 1.15, 0.55, 0.08); const al = quadro(1.05, 0.42, painel(210, 84, (g) => { g.fillStyle = '#ff3f5f'; g.fillRect(0, 0, 210, 84); texto(g, 'ALUGA-SE', 105, 46, 50, '#fff', 'center'); }), false); al.position.set(x + 2.6, 1.225, z + 3.29); cena.add(al);
  }
  { // ── CHURRASQUEIRA ──
    const { x, z } = S.churrasco;
    ob.cx('#c9694a', x - 5.8, 0.08, z - 2.7, 3.0, 1.0, 1.5, { solido: true }); ob.cx('#fff3e4', x - 5.8, 1.08, z - 2.7, 3.2, 0.12, 1.65); ob.cx('#b0553a', x - 5.8, 1.2, z - 3.2, 2.6, 1.15, 0.6); ob.cx('#b0553a', x - 5.8, 2.3, z - 3.2, 1.0, 1.1, 0.55); ob.cx('#fff3e4', x - 5.8, 3.4, z - 3.2, 1.2, 0.14, 0.72);
    for (let i = 0; i < 5; i++) { ob.cil('#dfe6f2', x - 6.7 + i * 0.45, 1.5, z - 2.5, 0.022, 1.5, { deitado: 'z' }); for (let k = 0; k < 3; k++) ob.cx(k % 2 ? '#8f3f2a' : '#c9694a', x - 6.7 + i * 0.45, 1.42, z - 2.75 + k * 0.3, 0.17, 0.17, 0.24); }
    v.brasa = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.8), new THREE.MeshStandardMaterial({ color: '#ff5a1f', emissive: '#ff5a1f', emissiveIntensity: 2.4 })); v.brasa.position.set(x - 5.8, 1.22, z - 2.55); cena.add(v.brasa);
    ob.cx('#d9a066', x + 1.8, 0.76, z + 0.5, 7.4, 0.15, 1.4); ob.bloquear(x + 1.8, z + 0.5, 7.4, 1.25); for (const dz of [-1.05, 2.05]) { ob.cx('#c98650', x + 1.8, 0.44, z + dz, 7.4, 0.11, 0.5); } for (const dx of [-1.4, 5]) ob.cx('#8a5c3a', x + dx, 0.08, z + 0.5, 0.25, 0.7, 1.2);
    for (let i = 0; i < 6; i++) { const px = x - 1.3 + i * 1.22; ob.cil('#fffaf0', px, 0.91, z + 0.5 + (i % 2 ? 0.36 : -0.36), 0.25, 0.04); ob.cx('#a8573a', px, 0.95, z + 0.5 + (i % 2 ? 0.36 : -0.36), 0.2, 0.08, 0.14); ob.cil(i % 2 ? '#3fae62' : '#ffb020', px + 0.42, 0.91, z + 0.5, 0.075, 0.34, { liso: true }); }
    ob.cx('#4fb4ff', x - 2.6, 0.08, z - 3.2, 1.3, 0.75, 0.8, { solido: true }); ob.cx('#fff', x - 2.6, 0.83, z - 3.2, 1.36, 0.12, 0.86); ob.cx(ESCURO, x + 6.9, 0.08, z - 3.4, 0.9, 1.6, 0.7, { solido: true }); for (const y of [0.55, 1.2]) ob.cil('#ff8a3d', x + 6.9, y, z - 3.02, 0.26, 0.08, { deitado: 'z', brilho: 0.5 });
    const p4: [number, number][] = [[-7.6, -4.1], [7.6, -4.1], [-7.6, 4.1], [7.6, 4.1]]; p4.forEach(([dx, dz]) => { ob.cil('#8a5c3a', x + dx, 0, z + dz, 0.1, 3.5, { solido: true }); });
    const fio = (a: [number, number], b: [number, number]) => { for (let i = 0; i <= 13; i++) { const k = i / 13; ob.bola(['#ffd04a', '#ff7ab0', '#4fb4ff', '#3fe08a'][i % 4], x + a[0] + (b[0] - a[0]) * k, 3.4 - Math.sin(k * N) * 0.75, z + a[1] + (b[1] - a[1]) * k, 0.2, 0.24, 0.2, { brilho: 1.9 }); } };
    fio(p4[0], p4[1]); fio(p4[2], p4[3]); fio(p4[0], p4[3]); fio(p4[1], p4[2]);
  }
  { // ── GERÊNCIA ──
    const { x, z } = S.gerencia;
    ob.cx('#b3324f', x, 0.082, z + 0.6, 7.2, 0.02, 4.6, { dura: true }); ob.cx('#ffd04a', x, 0.088, z + 0.6, 6.8, 0.02, 4.2, { dura: true }); ob.cx('#b3324f', x, 0.094, z + 0.6, 6.6, 0.02, 4.0, { dura: true });
    ob.cx('#6e4422', x, 0.08, z - 1.0, 4.4, 0.8, 1.4, { solido: true }); ob.cx('#8a5a30', x, 0.88, z - 1.0, 4.7, 0.13, 1.65); ob.cx('#ffd04a', x, 0.45, z - 0.28, 3.4, 0.09, 0.05, { liso: true }); ob.monitor(x - 1.2, 1.01, z - 1.25, 1.0, 0.58, '#ffe8a8'); ob.cx('#ffd04a', x + 0.2, 1.01, z - 0.45, 1.2, 0.2, 0.16, { liso: true, brilho: 0.2 }); ob.planta(x + 1.9, 1.01, z - 1.3, 0.6, '#fff');
    ob.cx('#2d2440', x, 0.45, z - 2.4, 0.95, 0.2, 0.85); ob.cx('#ff5c7e', x, 0.6, z - 2.8, 0.95, 0.95, 0.2);
    moldura('gerencia', 9.4, 1.6, painel(1500, 256, (g, w, h) => {
      g.fillStyle = '#17244f'; g.fillRect(0, 0, w, h); const cs = ['#ffd04a', '#4fe0ea', '#ff7ab0', '#3fe08a'];
      for (let k = 0; k < 4; k++) { const px = 16 + k * 372; g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.roundRect(px, 14, 354, 228, 22); g.fill(); g.fillStyle = cs[k]; g.strokeStyle = cs[k]; if (k % 2 === 0) for (let i = 0; i < 7; i++) { const b = 36 + ((i * 47 + k * 31) % 130); g.beginPath(); g.roundRect(px + 28 + i * 44, 220 - b, 30, b, 8); g.fill(); } else if (k === 1) { g.lineWidth = 10; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(px + 30 + i * 42, 190 - i * 14 - ((i * 29) % 40)); g.stroke(); } else { g.lineWidth = 30; g.beginPath(); g.arc(px + 177, 128, 74, -1.57, 2.9); g.stroke(); g.globalAlpha = 0.25; g.beginPath(); g.arc(px + 177, 128, 74, 2.9, 4.71); g.stroke(); g.globalAlpha = 1; } }
    }), 0, 1.78, '#ffd04a');
    ob.cil('#f7e3c8', x + 6.0, 0.6, z + 0.6, 1.05, 0.1); ob.cil('#6e4422', x + 6.0, 0.08, z + 0.6, 0.18, 0.53); ob.bloquear(x + 6, z + 0.6, 1.9, 1.9); for (const [a, g] of [[0, 1.57], [2.1, 3.6], [4.2, -0.5]] as [number, number][]) ob.cadeira(x + 6 + Math.cos(a + 0.6) * 1.6, z + 0.6 + Math.sin(a + 0.6) * 1.6, '#ffd04a', g - 0.9);
    // sino
    ob.cx('#6e4422', x - 6.0, 0.08, z + 0.4, 1.5, 0.16, 0.8); ob.bloquear(x - 6, z + 0.4, 1.5, 0.8); for (const s of [-1, 1]) ob.cx('#8a5a30', x - 6 + s * 0.62, 0.2, z + 0.4, 0.16, 1.85, 0.16); ob.cx('#8a5a30', x - 6, 2.0, z + 0.4, 1.6, 0.17, 0.2);
    v.sino = new THREE.Group(); const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.44, 0.62, 20), ob.mat('#ffd04a', 0.25, true)); b1.position.y = -0.42; const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), ob.mat('#8a5a30')); b2.position.y = -0.78; v.sino.add(b1, b2); v.sino.position.set(x - 6, 2.0, z + 0.4); b1.castShadow = !ob.leve; cena.add(v.sino);
    ob.planta(x - 7.7, 0.08, z + 3.5, 1.3, '#ffd04a'); ob.planta(x + 7.7, 0.08, z + 3.5, 1.3, '#ffd04a'); encostado('gerencia', () => { ob.estante(x + 6.6, z - 4.0, 2.6, '#6e4422'); ob.estante(x - 6.6, z - 4.0, 2.6, '#6e4422'); });
  }
  { // ── MÁQUINAS ──
    const { x, z } = S.maquinas; const leds: THREE.Matrix4[] = []; const m = new THREE.Matrix4();
    encostado('maquinas', () => { for (let i = 0; i < 6; i++) { const px = x - 4.6 + i * 1.84; ob.cx('#26343c', px, 0.08, z - 3.7, 1.5, 2.45, 1.0, { solido: true }); for (let k = 0; k < 7; k++) { ob.cx('#3b4d57', px, 0.3 + k * 0.31, z - 3.18, 1.3, 0.22, 0.05); for (let j = 0; j < 4; j++) leds.push(m.clone().compose(new THREE.Vector3(px - 0.48 + j * 0.16, 0.41 + k * 0.31, z - 3.14), new THREE.Quaternion(), new THREE.Vector3(0.08, 0.07, 0.03))); } } });
    v.leds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), leds.length); leds.forEach((q, i) => { v.leds.setMatrixAt(i, q); v.leds.setColorAt(i, new THREE.Color('#3dff9e')); }); paredes.get('maquinas')!.add(v.leds);
    ob.cx('#3b4d57', x, 0.08, z - 0.6, 4.2, 0.72, 1.1, { solido: true }); ob.cx('#3dff9e', x, 0.8, z - 0.6, 4.3, 0.05, 1.2, { brilho: 0.8 }); for (const dx of [-1.3, 0, 1.3]) ob.monitor(x + dx, 0.85, z - 0.75, 1.1, 0.66, '#7dffc0', 1.1);
    for (const s of [-1, 1]) { ob.cil('#ff8a3d', x + s * 5.2, 0.08, z + 2.2, 0.52, 1.5, { solido: true }); ob.cil('#ffd04a', x + s * 5.2, 0.6, z + 2.2, 0.54, 0.18, { brilho: 0.5 }); ob.cil('#8fa6b0', x + s * 5.2, 1.58, z + 2.2, 0.2, 0.5); }
  }
  { // ── COZINHA: o lugar do papo leve ──
    const { x, z } = S.cozinha;
    encostado('cozinha', () => {
      ob.cx('#fff6ea', x - 1.2, 0.08, z - 3.85, 7.0, 0.92, 1.0, { solido: true }); ob.cx('#c98650', x - 1.2, 1.0, z - 3.82, 7.15, 0.1, 1.1); for (let i = 0; i < 6; i++) { ob.cx('#ffe3c2', x - 4.05 + i * 1.14, 0.22, z - 3.33, 0.98, 0.66, 0.04); ob.cx('#c98650', x - 4.05 + i * 1.14, 0.72, z - 3.29, 0.4, 0.05, 0.05); }
      ob.cx('#5fd0c5', x + 4.2, 0.08, z - 3.8, 1.5, 2.15, 1.1, { solido: true }); ob.cx('#4bb8ad', x + 4.2, 1.35, z - 3.24, 1.4, 0.04, 0.03); for (const y of [0.9, 1.6]) ob.cx('#fffaf0', x + 3.68, y, z - 3.19, 0.07, 0.36, 0.07);
      ob.cx('#3a3348', x - 2.9, 1.1, z - 3.8, 1.3, 0.05, 0.85); for (const [p, q] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) ob.cil('#ff8a3d', x - 2.9 + p, 1.15, z - 3.8 + q, 0.17, 0.02, { brilho: 0.9 }); ob.cil('#ff5c7e', x - 3.2, 1.17, z - 3.95, 0.27, 0.32); ob.cil('#d1264a', x - 3.2, 1.49, z - 3.95, 0.29, 0.05); ob.bola('#fff6ea', x - 3.2, 1.58, z - 3.95, 0.11); ob.cil('#3a3348', x - 2.6, 1.17, z - 3.6, 0.25, 0.09); ob.cx('#3a3348', x - 2.6, 1.2, z - 3.2, 0.08, 0.05, 0.5);
      ob.cx('#2d2440', x + 0.8, 1.1, z - 3.85, 0.65, 0.66, 0.55); ob.cx('#3dff9e', x + 0.92, 1.55, z - 3.56, 0.2, 0.09, 0.02, { brilho: 1.4 }); ob.cil('#fffaf0', x + 0.75, 1.1, z - 3.48, 0.09, 0.16); for (let i = 0; i < 4; i++) ob.cil(['#ff5c7e', '#ffd04a', '#4fb4ff', '#3fe08a'][i], x + 1.5 + (i % 2) * 0.28, 1.1, z - 4.0 + Math.floor(i / 2) * 0.3, 0.1, 0.18); ob.cx('#dfe6f2', x - 1.0, 1.08, z - 3.8, 0.95, 0.04, 0.6, { liso: true }); ob.cil('#c8d0e0', x - 1.0, 1.1, z - 4.1, 0.03, 0.42, { liso: true });
      ob.cx('#c98650', x - 1.2, 2.2, z - 4.2, 5.6, 0.08, 0.36); for (let i = 0; i < 15; i++) ob.cil(['#ff9ab8', '#fff6ea', '#a8dcff', '#ffd04a'][i % 4], x - 3.8 + i * 0.37, 2.28, z - 4.2, 0.12, 0.2 + (i % 3) * 0.05);
    });
    ob.cx('#d9a066', x, 0.74, z + 1.55, 2.2, 0.12, 2.8); ob.bloquear(x, z + 1.55, 2.1, 2.6); for (const dz of [0.5, 2.6]) ob.cx('#8a5c3a', x, 0.08, z + dz, 1.1, 0.66, 0.2); for (const [dx, dz, g] of [[-1.9, 0.9, 1.57], [1.9, 0.9, -1.57], [-1.9, 2.2, 1.57], [1.9, 2.2, -1.57]] as [number, number, number][]) { ob.cadeira(x + dx, z + dz, '#5fd0c5', g); const px = x + Math.sign(dx) * 0.72; ob.cil('#fffaf0', px, 0.86, z + dz, 0.25, 0.04); ob.bola(dz > 1 ? '#8fd16b' : '#a8573a', px, 0.94, z + dz, 0.26, 0.13, 0.22); ob.cil(dz > 1 ? '#ffb020' : '#4fb4ff', px + 0.05, 0.86, z + dz - 0.38, 0.07, 0.2); }
    ob.cil('#ff5c7e', x, 0.86, z + 1.55, 0.3, 0.24); ob.bola('#ffe2a0', x, 1.1, z + 1.55, 0.52, 0.16, 0.52); ob.planta(x - 4.9, 0.08, z + 3.7, 1.15, '#5fd0c5'); ob.planta(x + 4.9, 0.08, z + 3.7, 1.15, '#5fd0c5');
  }
  { // ── ACADEMIA ──
    const { x, z } = S.academia;
    for (const dx of [-4.2, -1.8]) { ob.cx('#2d2440', x + dx, 0.08, z - 1.5, 1.05, 0.16, 2.1); ob.cx('#56506b', x + dx, 0.24, z - 1.45, 0.78, 0.03, 1.8); for (const s of [-1, 1]) ob.cx('#c6f24e', x + dx + s * 0.46, 0.2, z - 2.35, 0.08, 1.15, 0.08); ob.cx('#2d2440', x + dx, 1.25, z - 2.42, 1.0, 0.42, 0.1, { incl: -0.35 }); ob.cx('#8fffd0', x + dx, 1.32, z - 2.36, 0.72, 0.24, 0.05, { incl: -0.35, brilho: 0.9 }); }
    encostado('academia', () => { ob.cx('#dff4ff', x + 2.7, 0.35, z - 4.32, 5.6, 2.25, 0.06, { liso: true, brilho: 0.12 }); ob.cx('#c6f24e', x + 2.7, 0.27, z - 4.3, 5.8, 0.09, 0.1); ob.cx('#c6f24e', x + 2.7, 2.6, z - 4.3, 5.8, 0.09, 0.1); });
    ob.cx('#2d2440', x + 3.4, 0.08, z - 2.9, 3.6, 0.16, 0.8); ob.cx('#2d2440', x + 3.4, 0.75, z - 3.05, 3.6, 0.1, 0.45); for (const s of [-1, 1]) ob.cx('#2d2440', x + 3.4 + s * 1.7, 0.08, z - 3.0, 0.12, 0.85, 0.6); ob.bloquear(x + 3.4, z - 2.95, 3.6, 0.8); const halter = (px: number, py: number, pz: number, t: number, c: string) => { ob.cil('#dfe6f2', px, py, pz, 0.035 * t, 0.55 * t, { deitado: 'x', liso: true }); for (const s of [-1, 1]) ob.cil(c, px + s * 0.22 * t, py, pz, 0.13 * t, 0.12 * t, { deitado: 'x' }); }; for (let i = 0; i < 5; i++) { halter(x + 2.0 + i * 0.7, 0.98, z - 3.0, 1 + (i % 3) * 0.12, ['#ff5c7e', '#ffd04a', '#4fb4ff', '#c6f24e', '#ff8a3d'][i]); if (i < 4) halter(x + 2.3 + i * 0.7, 0.38, z - 2.8, 1.25, '#56506b'); }
    ob.cx('#ff5c7e', x + 3.4, 0.42, z + 0.6 - 0.05, 0.62, 0.16, 1.7); ob.cx('#2d2440', x + 3.4, 0.08, z + 0.1, 0.3, 0.35, 0.14); ob.cx('#2d2440', x + 3.4, 0.08, z + 1.1, 0.3, 0.35, 0.14); ob.cx('#4fb4ff', x + 1.2, 0.08, z + 2.3, 1.1, 0.05, 2.1); ob.cil('#ff8a3d', x - 5.3, 0.08, z + 2.6, 0.55, 0.62, { solido: true }); ob.cx('#c6f24e', x - 5.3, 0.7, z + 2.6, 0.5, 0.1, 0.5);
    ob.cil('#ff4d6d', x - 3.0, 1.2, z + 2.0, 0.36, 1.35); ob.cil('#2d2440', x - 3.0, 2.55, z + 2.0, 0.03, 0.75); ob.cil('#2d2440', x - 3.0, 0.08, z + 2.0 + 0.75, 0.08, 3.25, { solido: true }); ob.cx('#2d2440', x - 3.0, 3.25, z + 2.38, 0.1, 0.1, 0.85);
  }
  { // ── COWORKING ──
    const { x, z } = S.coworking;
    for (const [dx, dz] of [[-5.6, -2.2], [-2.8, -2.2], [2.8, -2.2], [5.6, -2.2], [-5.6, 1.4], [5.6, 1.4]]) mesaTrab(ob, x + dx, z + dz, '#7cc4ff', '#dff1ff'); mesaTrab(ob, x, z + 0.3, '#4f7fd0', '#fff2c8', true); ob.cil('#4f7fd0', x, 0.085, z + 0.85, 1.7, 0.02); ob.cil('#dbeaff', x, 0.09, z + 0.85, 1.45, 0.025);
    encostado('coworking', () => { ob.estante(x - 7.1, z - 3.9, 2.4, '#3a5580'); ob.estante(x + 7.1, z - 3.9, 2.4, '#3a5580'); for (let i = 0; i < 4; i++) { const px = x - 3.6 + i * 2.4; ob.cx('#fffaf0', px, 1.05, z - 4.32, 1.9, 1.45, 0.08); ob.cx(['#9fdcff', '#bfe9ff'][i % 2], px, 1.13, z - 4.28, 1.72, 1.28, 0.05, { brilho: 0.35 }); ob.cx('#fffaf0', px, 1.13, z - 4.24, 0.06, 1.28, 0.05); } });
    ob.cil('#fffaf0', x - 2.7, 0.08, z + 2.7, 0.62, 0.44); ob.cx('#ff8fa8', x - 2.7, 0.1, z + 3.9, 2.4, 0.45, 0.9, { solido: true }); ob.cx('#f0708c', x - 2.7, 0.1, z + 4.25, 2.4, 0.9, 0.25); ob.planta(x + 2.7, 0.08, z + 3.4, 1.35, '#ffd04a'); ob.planta(x - 8, 0.08, z + 3.9, 1.1, '#ffd04a'); ob.planta(x + 8, 0.08, z + 3.9, 1.1, '#ffd04a');
  }
  for (const id of ['reuniao', 'reuniao2'] as SalaId[]) { // ── SALAS DE REUNIÃO: aquário de vidro ──
    const { x, z, d, cor } = S[id];
    ob.cx('#f7e3c8', x, 0.74, z - 0.05, 2.5, 0.12, 3.6); ob.bloquear(x, z - 0.05, 2.4, 3.4); ob.cx('#3b2f55', x, 0.08, z - 0.05, 0.7, 0.67, 2.0); for (const [dx, dz, g] of [[-2.1, -0.9, 1.57], [2.1, -0.9, -1.57], [-2.1, 0.7, 1.57], [2.1, 0.7, -1.57]] as [number, number, number][]) { ob.cadeira(x + dx, z + dz, cor, g); ob.cx('#fffaf0', x + Math.sign(dx) * 0.8, 0.865, z + dz, 0.34, 0.015, 0.46); } ob.cadeira(x, z + 2.85, '#ffd04a', N); ob.cil('#ffd04a', x, 0.86, z - 0.2, 0.12, 0.22); ob.folha('#4fb866', x, 1.2, z - 0.2, 0.34, 0.4, 0.34);
    moldura(id, 4.4, 1.55, painel(800, 282, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2d2440'); gr.addColorStop(1, '#4a3a75'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const px = 26 + (i % 3) * 252; const py = 20 + Math.floor(i / 3) * 124; g.fillStyle = ['#ff9ab8', '#a8dcff', '#ffd98a', '#a6f0c4', '#d6bfff', '#ffb98a'][i]; g.beginPath(); g.roundRect(px, py, 236, 112, 16); g.fill(); g.fillStyle = 'rgba(45,36,64,.75)'; g.beginPath(); g.arc(px + 118, py + 42, 24, 0, 7); g.fill(); g.beginPath(); g.arc(px + 118, py + 112, 44, N, 0); g.fill(); } }), 0, 1.75);
    for (const l of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.3, 0.07), new THREE.MeshLambertMaterial({ color: '#d5f0ff', transparent: true, opacity: 0.24, depthWrite: false })); q.position.set(x + l * 3.0, 1.2, z + d / 2 - 0.1); q.renderOrder = 3; paredes.get(id)!.add(q); } ob.bloquear(x - 3.0, z + d / 2 - 0.1, 2.7, 0.2); ob.bloquear(x + 3.0, z + d / 2 - 0.1, 2.7, 0.2);
    encostado(id, () => { for (const l of [-1, 1]) { ob.cx(cor, x + l * 3.0, 2.35, z + d / 2 - 0.1, 2.8, 0.12, 0.14); ob.cx(cor, x + l * 1.62, 0.08, z + d / 2 - 0.1, 0.12, 2.3, 0.14); } ob.cx(cor, x, 2.35, z + d / 2 - 0.1, 3.3, 0.12, 0.14); });
  }
  { // ── QUIOSQUE DA PRAIA (lojinha) ──
    const { x, z } = S.quiosque; const kz = z - 0.6;
    ob.fechar(cena); for (const [dx, dz] of [[-2.1, -1.3], [2.1, -1.3], [-2.1, 1.1], [2.1, 1.1]]) ob.cil('#a06f42', x + dx, 0, kz + dz, 0.11, 2.75, { solido: true }); ob.cone('#e8c06a', x, 2.65, kz - 0.1, 3.5, 1.5, { giro: 0.4 }); ob.cone('#d9a94f', x, 3.45, kz - 0.1, 2.1, 1.1, { giro: 0.9 }); ob.cone('#e8c06a', x, 4.15, kz - 0.1, 1.0, 0.8); ob.fechar(paredes.get('quiosque')!, true);
    ob.cx('#5fe3c0', x, 0.08, kz + 0.95, 4.3, 0.95, 0.62, { solido: true }); ob.cx('#fff6ea', x, 1.03, kz + 0.95, 4.55, 0.1, 0.85); for (let i = 0; i < 6; i++) ob.cx(i % 2 ? '#fff6ea' : '#3cc7a2', x - 1.8 + i * 0.72, 0.16, kz + 1.27, 0.68, 0.8, 0.04); ob.bloquear(x, kz - 0.2, 4.2, 2.2);
    const cab = (dx: number, f: () => void) => { ob.cil('#8a5c3a', x + dx, 1.13, kz + 0.85, 0.05, 0.3); f(); }; cab(-1.6, () => { ob.cil('#f0cd84', x - 1.6, 1.42, kz + 0.85, 0.38, 0.03); ob.bola('#f0cd84', x - 1.6, 1.47, kz + 0.85, 0.4, 0.34, 0.4); }); cab(-0.7, () => { ob.cil('#2d2440', x - 0.7, 1.42, kz + 0.85, 0.32, 0.04); ob.cil('#2d2440', x - 0.7, 1.45, kz + 0.85, 0.2, 0.34); }); cab(0.2, () => { ob.cil('#ffd04a', x + 0.2, 1.42, kz + 0.85, 0.2, 0.12, { brilho: 0.5 }); for (let i = 0; i < 6; i++) ob.cone('#ffd04a', x + 0.2 + Math.cos(i) * 0.17, 1.53, kz + 0.85 + Math.sin(i) * 0.17, 0.05, 0.15, { brilho: 0.5 }); });
    ob.cil('#ff8a3d', x + 1.1, 1.13, kz + 0.85, 0.13, 0.34); ob.bola('#4fb866', x + 1.1, 1.55, kz + 0.85, 0.26); ob.cil('#ff5c8a', x + 1.6, 1.13, kz + 0.9, 0.1, 0.3); ob.cx('#ffd04a', x + 3.1, 0.05, z - 1.2, 0.6, 2.4, 0.14, { incl: -0.12 }); ob.cx('#ff4d6d', x + 3.1, 0.6, z - 1.1, 0.62, 0.3, 0.15, { incl: -0.12 }); ob.cx('#4fb4ff', x - 3.1, 0.05, z - 1.2, 0.6, 2.2, 0.14, { incl: -0.12 });
  }
  { // ── ROLETA ──
    const { x, z } = S.roleta; const y = 1.95; const rz = z - 0.75; ob.fechar(cena); for (const s of [-1, 1]) ob.cx('#7a5638', x + s * 0.75, 0, rz - 0.12, 0.2, 2.1, 0.2, { tomba: s * 0.2 }); ob.cx('#7a5638', x, 0.06, rz - 0.1, 2.6, 0.16, 0.7); ob.bloquear(x, rz, 2.7, 0.8); ob.cone('#ffd04a', x, y + 1.5, rz + 0.12, 0.13, 0.34, { tomba: Math.PI, brilho: 0.5 });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * N * 2; ob.bola(i % 2 ? '#fff3c4' : '#ff7a5c', x + Math.cos(a) * 1.55, y + Math.sin(a) * 1.55, rz, 0.15, 0.15, 0.15, { brilho: 1.5 }); }
    const cs = ['#8c7b9e', '#e8a24a', '#8c7b9e', '#6fa8bd', '#8c7b9e', '#cf5f56', '#8c7b9e', '#6fa8bd']; const txt = ['0', '2x', '0', '1x', '0', '3x', '0', '1x']; const t = painel(512, 512, (g) => { for (let i = 0; i < 8; i++) { const a0 = (i / 8) * N * 2 - N / 2 - N / 8; g.fillStyle = cs[i]; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 250, a0, a0 + N / 4); g.fill(); g.strokeStyle = '#fff3e4'; g.lineWidth = 5; g.stroke(); g.save(); g.translate(256, 256); g.rotate(a0 + N / 8 + N / 2); texto(g, txt[i], 0, -178, 74, '#fff', 'center'); g.restore(); } g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(256, 256, 46, 0, 7); g.fill(); g.strokeStyle = '#7a5638'; g.lineWidth = 8; g.stroke(); });
    v.roleta = new THREE.Group(); const dsc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 48), new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 })); dsc.position.z = 0.09; const bor = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.14, 40), ob.mat('#7a5638')); bor.rotation.x = N / 2; bor.castShadow = !ob.leve; v.roleta.add(bor, dsc); v.roleta.position.set(x, y, rz); cena.add(v.roleta);
  }
  { // ── MIRANTE DA CAPTAÇÃO ──
    const { x, z } = S.captacao; const tz = z - 1.4;
    for (const [dx, dz] of [[-1.5, -1.3], [1.5, -1.3], [-1.5, 1.3], [1.5, 1.3]]) ob.cx('#b98350', x + dx, 0, tz + dz, 0.24, 2.7, 0.24, { solido: true, tomba: 0 }); ob.bloquear(x, tz, 3.4, 3.0);
    for (const dz of [-1.3, 1.3]) { ob.cx('#a06f42', x, 1.1, tz + dz, 3.4, 0.12, 0.12, { tomba: 0.62 }); ob.cx('#a06f42', x, 1.1, tz + dz, 3.4, 0.12, 0.12, { tomba: -0.62 }); }
    ob.cx('#e0b27a', x, 2.7, tz, 3.7, 0.18, 3.3); for (const dz of [-1.55, 1.55]) ob.cx('#fff3e4', x, 3.4, tz + dz, 3.7, 0.13, 0.13); for (const dx of [-1.75, 1.75]) ob.cx('#fff3e4', x + dx, 3.4, tz, 0.13, 0.13, 3.2); for (const [dx, dz] of [[-1.75, -1.55], [1.75, -1.55], [-1.75, 1.55], [1.75, 1.55]]) ob.cx('#fff3e4', x + dx, 2.85, tz + dz, 0.16, 1.9, 0.16);
    ob.cone('#ffe45c', x, 4.7, tz, 2.75, 1.25, { giro: N / 4 }); ob.cone('#ff8a3d', x, 5.35, tz, 1.45, 0.7, { giro: N / 4 });
    ob.cil(ESCURO, x + 0.2, 2.88, tz + 1.0, 0.06, 0.95); for (const s of [-1, 1]) ob.cil(ESCURO, x + 0.2 + s * 0.14, 3.9, tz + 1.15, 0.13, 0.62, { deitado: 'z', liso: true });
    for (let i = 0; i < 7; i++) ob.cx('#fff3e4', x - 1.0, 0.25 + i * 0.37, tz + 1.62 + (7 - i) * 0.05, 0.75, 0.08, 0.12);
    ob.cx('#8a5c3a', x + 2.9, 0, z + 1.35, 0.14, 1.3, 0.14); ob.cx('#8a5c3a', x + 1.3, 0, z + 1.35, 0.14, 1.3, 0.14); ob.bloquear(x + 2.1, z + 1.35, 2.2, 0.4);
    const mapa = quadro(2.3, 1.35, painel(460, 270, (g, w, h) => { g.fillStyle = '#bfe8a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fd0f2'; g.beginPath(); g.moveTo(w, 0); g.lineTo(w * 0.72, 0); g.bezierCurveTo(w * 0.62, h * 0.4, w * 0.86, h * 0.6, w * 0.7, h); g.lineTo(w, h); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 90); g.lineTo(330, 150); g.moveTo(120, 0); g.lineTo(170, h); g.stroke(); [['#ff3f5f', 90, 180], ['#ffb020', 240, 80], ['#ff3f5f', 262, 210]].forEach(([c, px, py]) => { g.fillStyle = c as string; g.beginPath(); g.arc(px as number, py as number, 22, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px as number, py as number, 9, 0, 7); g.fill(); }); }), false); mapa.position.set(x + 2.1, 1.55, z + 1.44); cena.add(mapa); ob.cx('#8a5c3a', x + 2.1, 0.82, z + 1.36, 2.5, 1.5, 0.08);
  }
  ob.fechar(cena);

  // ── o que aparece na mesa conforme conquista ──
  const { x: mx, z: mz } = S.mesa; const py = 0.9; const pz = mz - 1.05;
  const item = (k: string, dx: number, dz: number, partes: [THREE.BufferGeometry, string, number, number?, number?][], y = py) => { const g = new THREE.Group(); partes.forEach(([geo, cor, h, b, lado]) => { const q = new THREE.Mesh(geo, ob.mat(cor, b || 0)); q.position.set(lado || 0, h, 0); q.castShadow = !ob.leve; g.add(q); }); g.position.set(mx + dx, y, pz + dz); g.visible = false; cena.add(g); v.itens.set(k, g); };
  const cil = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a, b, h, 18); const cx = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d); const co = (r: number, h: number) => new THREE.ConeGeometry(r, h, 16);
  item('planta', -1.7, -0.35, [[cil(0.17, 0.13, 0.24), '#ff7ab0', 0.12], [new THREE.IcosahedronGeometry(0.27, 0), '#4fb866', 0.44]]);
  item('foguete', 1.2, -0.35, [[cil(0.12, 0.16, 0.44), '#fff6ea', 0.32], [co(0.13, 0.25), '#ff3f5f', 0.66, 0.3], [cil(0.07, 0.07, 0.05), '#4fb4ff', 0.38, 0.4], [co(0.1, 0.2), '#ffb020', 0.05, 1]]);
  item('predinho', 1.72, -0.3, [[cx(0.4, 0.86, 0.34), '#ffd04a', 0.43, 0.35], [cx(0.5, 0.07, 0.44), '#fff6ea', 0.89]]);
  item('binoculo', -1.2, 0.3, [[cil(0.08, 0.1, 0.27), '#2d2440', 0.14, 0, -0.1], [cil(0.08, 0.1, 0.27), '#2d2440', 0.14, 0, 0.1], [cx(0.14, 0.08, 0.08), '#ffe45c', 0.17, 0.3]]);
  item('chave', 1.0, 0.36, [[new THREE.TorusGeometry(0.1, 0.035, 8, 18), '#ffd04a', 0.12, 0.3], [cx(0.3, 0.05, 0.05), '#ffd04a', 0.12, 0.3, 0.24]]);
  item('caneca', -0.95, -0.1, [[cil(0.11, 0.1, 0.23), '#ff8a3d', 0.115], [cil(0.095, 0.095, 0.02), '#5a3420', 0.225]]);
  item('ampulheta', 1.75, 0.3, [[cil(0.14, 0.14, 0.04), '#c98650', 0.02], [co(0.12, 0.17), '#ffe2a0', 0.12, 0.2], [cil(0.12, 0.01, 0.17), '#dff4ff', 0.29], [cil(0.14, 0.14, 0.04), '#c98650', 0.4]]);
  item('robo', -1.75, 0.28, [[cx(0.26, 0.24, 0.2), '#dfe6f2', 0.12], [cx(0.3, 0.2, 0.22), '#8fa6b0', 0.35], [cx(0.2, 0.06, 0.02), '#3dff9e', 0.36, 1.6], [cil(0.015, 0.015, 0.12), '#2d2440', 0.51], [new THREE.SphereGeometry(0.035, 10, 8), '#ff3f5f', 0.59, 1.5]]);
  return v;
}

/** Poste com as setas: o nome da cidade e das praças onde a imobiliária trabalha */
export function placasDaCidade(ob: Obra, r: { cidade: string; placas: string[] }): THREE.Group {
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.1, 12), ob.mat('#6b4a33')); p.position.y = 1.55; p.castShadow = !ob.leve; g.add(p);
  [r.cidade, ...r.placas].slice(0, 4).forEach((nome, i) => { const cor = ['#c9674f', '#4f8ba3', '#6fa05a', '#d9a94f'][i]; const l = i % 2 ? -1 : 1; const t = painel(420, 92, (c, w, h) => { c.fillStyle = cor; c.beginPath(); if (l > 0) { c.moveTo(4, 4); c.lineTo(w - 46, 4); c.lineTo(w - 4, h / 2); c.lineTo(w - 46, h - 4); c.lineTo(4, h - 4); } else { c.moveTo(w - 4, 4); c.lineTo(46, 4); c.lineTo(4, h / 2); c.lineTo(46, h - 4); c.lineTo(w - 4, h - 4); } c.closePath(); c.fill(); c.strokeStyle = '#fff3e4'; c.lineWidth = 5; c.stroke(); texto(c, nome, w / 2 - l * 14, h / 2 + 4, 52, '#fff', 'center'); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.43), new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide })); m.position.set(l * 0.5, 2.85 - i * 0.5, 0.1); m.rotation.y = l * -0.12; g.add(m); });
  return g;
}

/** De quem é a sala particular que está aberta agora */
export function escreverPorta(m: THREE.Mesh, dono: string) {
  const mt = m.material as THREE.MeshBasicMaterial; mt.map?.dispose();
  mt.map = painel(460, 100, (g, w, h) => { g.fillStyle = '#ffd04a'; g.fillRect(0, 0, w, h); texto(g, `Sala: ${dono}`.slice(0, 20), w / 2, h / 2 + 4, 58, '#2d2440', 'center'); }); mt.needsUpdate = true;
}

export function desenharRelogio(r: Vivos['relogio']) {
  const { g, tex } = r; const d = new Date(); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 200, 200); g.strokeStyle = '#ff9a6b'; g.lineWidth = 12; g.beginPath(); g.arc(100, 100, 92, 0, 7); g.stroke(); g.fillStyle = '#2d2440';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * N * 2; g.beginPath(); g.arc(100 + Math.cos(a) * 74, 100 + Math.sin(a) * 74, i % 3 ? 4 : 7, 0, 7); g.fill(); }
  const pont = (a: number, c: number, l: number, cor: string) => { g.strokeStyle = cor; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(100, 100); g.lineTo(100 + Math.sin(a) * c, 100 - Math.cos(a) * c); g.stroke(); };
  pont(((d.getHours() % 12) + d.getMinutes() / 60) * (N / 6), 42, 12, '#2d2440'); pont(d.getMinutes() * (N / 30), 64, 8, '#ff3f5f'); g.beginPath(); g.arc(100, 100, 8, 0, 7); g.fill(); tex.needsUpdate = true;
}
