/** Como cada perfil de cliente se veste. Separado do 3D porque o cartão e o mapa também usam. */
import type { Perfil } from './rua';
import { PELES, type Extra, type Visual } from './salas';

const semente = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h; };
const ROUPA: Record<Perfil, { camisa: string; calca: string; extra: Extra; corte: number[] }> = {
  novo: { camisa: '#e9b949', calca: '#39415a', extra: 'nenhum', corte: [0, 1, 4] }, atrasado: { camisa: '#9a9186', calca: '#5c5650', extra: 'nenhum', corte: [0, 5, 3] },
  retorno: { camisa: '#6d97bd', calca: '#3b3f52', extra: 'nenhum', corte: [1, 0, 2] }, visita: { camisa: '#e08b52', calca: '#6b7a8c', extra: 'bone', corte: [0] },
  proposta: { camisa: '#333c55', calca: '#262c40', extra: 'nenhum', corte: [0, 3] }, sumido: { camisa: '#8fb8a4', calca: '#4c5560', extra: 'nenhum', corte: [1, 2, 4] }, dono: { camisa: '#6f9a72', calca: '#8a7355', extra: 'palha', corte: [3] },
  duvida: { camisa: '#7d6a94', calca: '#40394f', extra: 'oculos', corte: [3, 5, 2] }, venda: { camisa: '#f6f0e4', calca: '#efe6d4', extra: 'nenhum', corte: [0, 1] },
};
const CABELO = ['#2a2126', '#54382a', '#8a5b34', '#b9b0a6'];
export function visualCliente(p: Perfil, id: string): Visual { const h = semente(id); const r = ROUPA[p]; return { pele: PELES[h % PELES.length], cabelo: CABELO[(h >>> 4) % CABELO.length], camisa: r.camisa, calca: r.calca, corte: r.corte[(h >>> 7) % r.corte.length], extra: r.extra }; }

