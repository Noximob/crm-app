/**
 * O TERRENO DA NOX — como ele é de verdade: 32 m de frente por 54 de fundo, de frente pra rua (sul).
 * Na frente a imobiliária; depois o gramadão (com a casinha da Nega); um pouco depois da metade, o muro
 * cinza com o portão automático no meio; atrás, as três casas e, lá no fundo, a kitnet mais fina.
 *
 * Tudo desenhado por código e juntado em lote, como o resto da cidade: não pesa no notebook.
 * Mudar medida ou lugar é em `salas.ts` (TERRENO, ESCRITORIO, MURO_Z, PORTAO, CASAS, KITNET, CASINHA_NEGA).
 */
import * as THREE from 'three';
import type { Obra } from './obra';
import { letreiro, totemNox } from './moveis';
import { CASAS, CASINHA_NEGA, ESCRITORIO, KITNET, MURO_Z, PORTAO, RUA_DA_FRENTE, TERRENO } from './salas';

const BRANCO = '#f3f2ef'; const CINZA_CLARO = '#e4e2de'; const ACO = '#2b2f36'; const CONCRETO = '#8b8f94'; const VIDRO_ESCURO = '#3e5566';
const MADEIRA = '#a9794f'; const ASFALTO = '#4a4d52'; const CALCADA = '#d9d6d0'; const LUZ = '#ffe3b4';

/** O que se mexe no terreno: o que abaixa quando a gente passa atrás, e o portão que abre sozinho */
export interface Terreno {
  /** grupos que abaixam quando a pessoa está atrás deles (a câmera vem do sul) */
  abaixam: { g: THREE.Group; x0: number; x1: number; fundo: number; k: number }[];
  portao: THREE.Group; abre: number;
}

export function montarTerreno(ob: Obra, cena: THREE.Object3D): Terreno {
  const T = TERRENO; const meio = (T.x0 + T.x1) / 2; const abaixam: Terreno['abaixam'] = [];
  const R = RUA_DA_FRENTE;

  // ── a rua da frente: calçada, asfalto com a faixa do meio e a faixa de pedestre na porta da Nox ──
  ob.cx(CALCADA, (R.x0 + R.x1) / 2, 0, R.z0 - 0.7, R.x1 - R.x0, 0.06, 1.4, { dura: true });
  ob.cx(ASFALTO, (R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2, R.x1 - R.x0, 0.04, R.z1 - R.z0, { dura: true });
  for (let x = R.x0 + 2; x < R.x1 - 1; x += 4.2) ob.cx('#f2c14e', x, 0.045, (R.z0 + R.z1) / 2, 2.1, 0.01, 0.13, { dura: true });
  for (let i = 0; i < 7; i++) ob.cx('#f3f2ef', meio - 3 + i, 0.047, (R.z0 + R.z1) / 2, 0.55, 0.01, R.z1 - R.z0 - 0.6, { dura: true });
  ob.cx(CALCADA, (R.x0 + R.x1) / 2, 0, R.z1 + 0.6, R.x1 - R.x0, 0.06, 1.2, { dura: true });
  for (const x of [meio - 13, meio + 11]) { ob.cil(ACO, x, 0, R.z0 - 0.9, 0.055, 3.7, { solido: true }); ob.cx(ACO, x + 0.3, 3.6, R.z0 - 0.9, 0.74, 0.07, 0.13, { dura: true }); ob.cx('#fff3d6', x + 0.46, 3.565, R.z0 - 0.9, 0.38, 0.03, 0.09, { brilho: 2, dura: true }); }

  // ── os muros cinza do terreno (laterais e fundo) ──
  const muro = (x: number, z: number, w: number, d: number, h = 1.9) => { ob.cx(CONCRETO, x, 0, z, w, h, d, { dura: true, solido: true }); ob.cx('#a2a6ab', x, h, z, w + 0.06, 0.06, d + 0.06, { dura: true }); };
  muro(T.x0, (T.z0 + T.z1) / 2, 0.24, T.z1 - T.z0);
  muro(T.x1, (T.z0 + ESCRITORIO.z - ESCRITORIO.d / 2) / 2, 0.24, ESCRITORIO.z - ESCRITORIO.d / 2 - T.z0);
  muro(meio, T.z0, T.x1 - T.x0, 0.24);

  // ── a imobiliária, de frente pra rua ──
  {
    const g = new THREE.Group(); cena.add(g); ob.fechar(cena);
    const { x, z, w, d } = ESCRITORIO; const fr = z + d / 2; const H = 3.8; ob.bloquear(x, z, w, d);
    ob.cx(CALCADA, x, 0, z + 0.2, w + 0.8, 0.12, d + 0.8, { dura: true });
    ob.cx(BRANCO, x, 0.12, z - 0.15, w, H, d - 0.3, { dura: true });
    // vitrine de vidro escuro com os montantes de aço, a porta e a marquise
    ob.cx(VIDRO_ESCURO, x - 2.6, 0.2, fr - 0.02, 12.4, 3.0, 0.08, { dura: true, liso: true });
    for (let i = 0; i < 8; i++) ob.cx(ACO, x - 8.8 + i * 1.77, 0.18, fr + 0.03, 0.08, 3.06, 0.1, { dura: true });
    ob.cx(ACO, x - 2.6, 3.2, fr + 0.03, 12.6, 0.1, 0.12, { dura: true }); ob.cx(ACO, x - 2.6, 0.14, fr + 0.03, 12.6, 0.08, 0.12, { dura: true });
    ob.cx('#cfe6ee', x - 2.6, 0.2, fr + 0.07, 1.9, 2.5, 0.04, { dura: true, vidro: true });
    // o que fica no alto some quando o prédio abaixa (abaixado, virava uma placa escura na frente da câmera)
    ob.fechar(g); ob.cx(ACO, x - 2.6, 3.0, fr + 0.8, 5.4, 0.13, 1.6, { dura: true }); for (const s of [-1, 1]) ob.cx(LUZ, x - 2.6 + s * 1.6, 2.97, fr + 1.1, 0.24, 0.03, 0.24, { brilho: 1.6, dura: true });
    ob.cx(ACO, x, H + 0.12, z - 0.15, w + 0.12, 0.4, d - 0.2, { dura: true }); ob.fechar(g, true);
    // ripado de madeira no lado direito e a platibanda preta lá em cima
    for (let i = 0; i < 16; i++) ob.cx(MADEIRA, x + 4.4 + i * 0.36, 0.12, fr + 0.05, 0.16, H - 0.1, 0.12, { dura: true });
    // floreiras na calçada da frente
    for (const s of [-1, 1]) { ob.cx(BRANCO, x + s * 8.7, 0.12, fr + 1.2, 1.6, 0.5, 0.9, { solido: true }); for (let k = 0; k < 4; k++) ob.folha(k % 2 ? '#5f9a55' : '#7fb068', x + s * 8.7 - 0.5 + k * 0.33, 0.85, fr + 1.2, 0.45, 0.42, 0.45, { giro: k }); }
    ob.fechar(g);
    const placa = letreiro('NOX IMÓVEIS', '#ff1e56', 10); placa.scale.setScalar(1.35); placa.position.set(x - 2.6, H + 1.05, fr + 0.12); placa.userData.some = true; g.add(placa);
    abaixam.push({ g, x0: x - w / 2, x1: x + w / 2, fundo: z - d / 2, k: 1 });
    totemNox(ob, cena, x - 11.2, fr + 1.1); // a marca do app na calçada da imobiliária
  }
  // o corredor do lado direito, da calçada até o gramado
  ob.cx(CALCADA, ESCRITORIO.x + ESCRITORIO.w / 2 + 3, 0, ESCRITORIO.z, 5.2, 0.05, ESCRITORIO.d + 0.8, { dura: true });

  // ── o gramadão: casinha da Nega, o potinho, banco, palmeiras e o caminho de pedra até o portão ──
  {
    const { x, z } = CASINHA_NEGA;
    ob.cx(BRANCO, x, 0, z, 1.3, 0.95, 1.4, { dura: true, solido: true }); ob.cx('#211d20', x, 0.08, z + 0.72, 0.62, 0.62, 0.04, { dura: true });
    for (const s of [-1, 1]) ob.cx(ACO, x + s * 0.36, 1.02, z, 0.86, 0.08, 1.6, { dura: true, tomba: s * -0.62 });
    ob.cil('#ff3f5f', x + 1.05, 0, z + 0.7, 0.2, 0.1); ob.cil('#7a4a2a', x + 1.05, 0.08, z + 0.7, 0.15, 0.03);
    const placa = letreiro('NEGA', '#f2c14e', 1.1); placa.scale.setScalar(0.55); placa.position.set(x, 1.35, z + 0.78); cena.add(placa);
  }
  for (let i = 0; i < 9; i++) { const k = i / 8; ob.cil('#bdb8ae', ESCRITORIO.x + ESCRITORIO.w / 2 + 3 - k * (ESCRITORIO.x + ESCRITORIO.w / 2 + 3 - PORTAO.x), 0, ESCRITORIO.z - ESCRITORIO.d / 2 - 0.8 - k * (ESCRITORIO.z - ESCRITORIO.d / 2 - 1.5 - MURO_Z), 0.38, 0.05); }
  ob.cx(MADEIRA, meio - 9, 0.42, MURO_Z + 4.5, 2.2, 0.1, 0.6); ob.cx(MADEIRA, meio - 9, 0.62, MURO_Z + 4.22, 2.2, 0.45, 0.08); for (const s of [-1, 1]) { ob.cx(ACO, meio - 9 + s * 0.95, 0, MURO_Z + 4.5, 0.08, 0.44, 0.5); ob.sentavel(meio - 9 + s * 0.5, MURO_Z + 4.58, 0); }
  ob.coqueiro(T.x0 + 2.4, MURO_Z + 2.6, 0.85); ob.coqueiro(T.x1 - 2.2, MURO_Z + 3.4, 0.8); ob.arvore(T.x0 + 3, ESCRITORIO.z - ESCRITORIO.d / 2 - 3, 0.85, '#6fa05a');

  // ── o muro do meio, cinza, com o portão automático ──
  const vao = PORTAO.w / 2 + 0.35;
  muro((T.x0 + PORTAO.x - vao) / 2, MURO_Z, PORTAO.x - vao - T.x0, 0.26, 2.2); muro((PORTAO.x + vao + T.x1) / 2, MURO_Z, T.x1 - PORTAO.x - vao, 0.26, 2.2);
  for (const s of [-1, 1]) { ob.cx('#7c8085', PORTAO.x + s * vao, 0, MURO_Z, 0.5, 2.5, 0.5, { dura: true, solido: true }); ob.cx('#7fd17f', PORTAO.x + s * vao, 2.2, MURO_Z + 0.26, 0.12, 0.12, 0.03, { brilho: 1.4, dura: true }); }
  const portao = new THREE.Group(); cena.add(portao); ob.fechar(cena);
  for (let i = 0; i < 9; i++) ob.cx('#3b3f45', 0, 0.16 + i * 0.22, 0, PORTAO.w, 0.15, 0.07, { dura: true });
  for (const s of [-1, 1]) ob.cx(ACO, s * PORTAO.w / 2, 0.1, 0, 0.09, 2.05, 0.09, { dura: true });
  ob.fechar(portao); portao.position.set(PORTAO.x, 0, MURO_Z - 0.22);

  // ── atrás do muro: o pátio, as três casas e a kitnet ──
  ob.cx(CALCADA, meio, 0, MURO_Z - 2.2, T.x1 - T.x0 - 0.5, 0.05, 4.0, { dura: true });
  CASAS.forEach(([hx, hz], i) => {
    const g = new THREE.Group(); cena.add(g); ob.fechar(cena); const w = 8.6; const d = 9; const H = 3.2; const fr = hz + d / 2; ob.bloquear(hx, hz, w, d);
    ob.cx(MADEIRA, hx, H, hz + 0.25, w + 0.5, 0.2, d + 0.9, { dura: true }); ob.cx(ACO, hx, H + 0.2, hz + 0.25, w + 0.55, 0.06, d + 0.95, { dura: true }); ob.fechar(g, true);
    ob.cx([BRANCO, CINZA_CLARO, '#efe7da'][i % 3], hx, 0, hz, w, H, d, { dura: true });
    ob.cx(VIDRO_ESCURO, hx - 1.4, 0.12, fr + 0.02, 4.0, 2.3, 0.06, { dura: true, liso: true }); ob.cx(ACO, hx - 1.4, 2.42, fr + 0.04, 4.1, 0.07, 0.08, { dura: true }); ob.cx(ACO, hx - 1.4, 0.12, fr + 0.04, 0.06, 2.3, 0.08, { dura: true });
    ob.cx(VIDRO_ESCURO, hx + 2.6, 1.0, fr + 0.02, 1.5, 1.1, 0.06, { dura: true, liso: true }); ob.cx(LUZ, hx + 1.0, 2.3, fr + 0.06, 0.2, 0.2, 0.06, { brilho: 1.3, dura: true });
    ob.cx(CALCADA, hx - 1.4, 0, fr + 0.6, 4.4, 0.06, 1.2, { dura: true }); ob.planta(hx + 3.4, 0, fr + 0.8, 0.8, '#e4e2de');
    ob.fechar(g); abaixam.push({ g, x0: hx - w / 2, x1: hx + w / 2, fundo: hz - d / 2, k: 1 });
  });
  {
    const g = new THREE.Group(); cena.add(g); ob.fechar(cena); const { x, z, w, d } = KITNET; const H = 5.4; const fr = z + d / 2; ob.bloquear(x, z, w, d);
    ob.cx(ACO, x, H, z, w + 0.1, 0.2, d + 0.1, { dura: true }); ob.cx(ACO, x, 2.75, KITNET.z + d / 2 + 0.6, w, 0.08, 1.2, { dura: true }); ob.cx(ACO, x, 3.6, KITNET.z + d / 2 + 1.18, w, 0.05, 0.05, { dura: true }); ob.fechar(g, true);
    ob.cx(BRANCO, x, 0, z, w, H, d, { dura: true });
    for (let i = 0; i < 12; i++) ob.cx(MADEIRA, x - w / 2 + 0.3 + i * 0.46, 2.8, fr + 0.05, 0.18, 2.5, 0.1, { dura: true });
    ob.cx(VIDRO_ESCURO, x - 1.1, 0.12, fr + 0.02, 1.6, 2.3, 0.06, { dura: true, liso: true }); ob.cx(VIDRO_ESCURO, x + 1.3, 0.9, fr + 0.02, 1.6, 1.2, 0.06, { dura: true, liso: true });
    ob.cx(LUZ, x - 1.1, 2.55, fr + 0.06, 0.2, 0.2, 0.06, { brilho: 1.3, dura: true });
    ob.fechar(g); abaixam.push({ g, x0: x - w / 2, x1: x + w / 2, fundo: z - d / 2, k: 1 });
  }
  ob.cx(CALCADA, KITNET.x, 0, (KITNET.z + KITNET.d / 2 + CASAS[0][1] - 4.5) / 2, 1.6, 0.05, CASAS[0][1] - 4.5 - KITNET.z - KITNET.d / 2, { dura: true });
  ob.fechar(cena);
  return { abaixam, portao, abre: 0 };
}

/** Quem tá perto do portão: ele abre sozinho e fecha quando a pessoa passa */
/** Devolve se algo grande mexeu (portão ou casa abaixando): é a deixa pra refazer a sombra */
export function passoTerreno(t: Terreno, px: number, pz: number, dt: number, outros: { x: number; z: number }[] = []): boolean {
  const perto = [{ x: px, z: pz }, ...outros].some((p) => Math.abs(p.x - PORTAO.x) < 4.6 && Math.abs(p.z - MURO_Z) < 4.6);
  const antes = t.abre; t.abre += ((perto ? 1 : 0) - t.abre) * Math.min(1, dt * 3.2); if (Math.abs(t.abre - (perto ? 1 : 0)) < 0.002) t.abre = perto ? 1 : 0; t.portao.position.x = PORTAO.x - t.abre * (PORTAO.w + 0.25); let mexeu = t.abre !== antes;
  // o que fica na frente da câmera abaixa enquanto a pessoa está atrás
  for (const a of t.abaixam) {
    const atras = pz < a.fundo + 0.4 && pz > a.fundo - 12 && px > a.x0 - 3 && px < a.x1 + 3;
    const alvo = atras ? 0.16 : 1; a.k += (alvo - a.k) * Math.min(1, dt * 8); if (Math.abs(a.k - alvo) < 0.004) a.k = alvo; if (a.g.scale.y === a.k) continue; a.g.scale.y = a.k; mexeu = true; for (const q of a.g.children) if (q.userData.some) q.visible = a.k > 0.62;
  }
  return mexeu;
}
