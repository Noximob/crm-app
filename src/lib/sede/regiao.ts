/**
 * A REGIÃO — o que muda de uma imobiliária pra outra. O jogo é o mesmo no Brasil
 * inteiro; cidade, praças e prédios vêm de `sedeConfig/{imobiliariaId}` no banco.
 * Com latitude e longitude, os prédios ficam na ordem e na distância de verdade.
 */
export interface PredioRegiao { nome: string; vendidas: number; total: number; lat?: number; lng?: number; /** só na demonstração: quanto da ponte aparece (0 a 1), sem mostrar número */ progresso?: number }
/** Quanto do prédio já foi vendido, de 0 a 1 (a demonstração usa o progresso, sem número) */
export const fracaoVendida = (p: PredioRegiao) => p.progresso ?? Math.min(p.vendidas, p.total) / Math.max(1, p.total);
/** O que a placa do prédio diz: nome e quanto vendeu; na demonstração, só o nome */
export const placaDoPredio = (p: PredioRegiao) => (p.progresso !== undefined ? p.nome : `${p.nome}: ${p.vendidas} de ${p.total}`);
export interface Regiao { cidade: string; placas: string[]; sede?: { lat: number; lng: number }; predios: PredioRegiao[] }
export const REGIAO_EXEMPLO: Regiao = { cidade: 'Centro', placas: ['Praia', 'Lagoa'], predios: [{ nome: 'Vila das Conchas', vendidas: 14, total: 20 }, { nome: 'Studio Farol', vendidas: 6, total: 24 }, { nome: 'Jardim da Barra', vendidas: 18, total: 18 }] };
export const MAX_PREDIOS = 6;
/** Sem coordenada, usa estes lugares, na ordem da lista */
const VAGAS: [number, number][] = [[67, 13], [72, -7], [71, 33], [84, 4], [84, 23], [82, 46]];

/** Onde fica cada prédio no mar do jogo: norte pra cima, mais longe = mais longe, sem um em cima do outro */
export function lugarDosPredios(r: Regiao): [number, number][] {
  const ps = r.predios.slice(0, MAX_PREDIOS); const s = r.sede; if (!s || ps.some((p) => p.lat === undefined || p.lng === undefined)) return ps.map((_, i) => VAGAS[i]);
  const km = ps.map((p) => { const norte = (p.lat! - s.lat) * 111.32; const leste = (p.lng! - s.lng) * 111.32 * Math.cos((s.lat * Math.PI) / 180); return { norte, d: Math.hypot(norte, leste) }; }); const max = Math.max(0.1, ...km.map((k) => k.d));
  const pos = km.map(({ norte, d }): [number, number] => { const ang = Math.asin(Math.max(-1, Math.min(1, d ? -norte / d : 0))) * 0.62; const raio = 24 + 22 * (d / max); return [46 + Math.cos(ang) * raio, 14 + Math.sin(ang) * raio]; });
  for (let volta = 0; volta < 60; volta++) for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) { const dx = pos[j][0] - pos[i][0]; const dz = pos[j][1] - pos[i][1]; const l = Math.hypot(dx, dz) || 0.01; if (l < 12.5) { const k = (12.5 - l) / 2 + 0.05; const ux = l > 0.02 ? dx / l : 0; const uz = l > 0.02 ? dz / l : 1; pos[i][0] = Math.max(64, pos[i][0] - ux * k); pos[i][1] -= uz * k; pos[j][0] = Math.max(64, pos[j][0] + ux * k); pos[j][1] += uz * k; } }
  return pos.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
}
