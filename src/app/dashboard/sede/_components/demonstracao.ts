/** O que aparece no modo Espelho (demonstração). Pessoas e números inventados. */
import type { DadosSede } from '@/components/sede/SedeJogo';
import { COLEGAS_DEMO } from '@/components/sede/roteiro';
import { SALAS } from '@/lib/sede/salas';

export const DEMONSTRACAO: DadosSede = {
  eu: 'eu', nome: 'Visitante', pontos: 84, pontosTemporada: 260, vendas: 7, metaVendas: 15, marcadas: 6,
  dia: { atrasadas: 3, marquei: 0, hoje: [{ nome: 'Gustavo', hora: '16h' }], propostas: 1 }, colegas: COLEGAS_DEMO, pode: SALAS.map((s) => s.id),
  // os prédios da casa, sem número de venda (isso mora no banco). Os pontos de verdade se põem nos Ajustes da Sede.
  regiao: { cidade: 'Penha', placas: ['Balneário Piçarras', 'Barra Velha'], predios: [
    { nome: 'Ayra', vendidas: 0, total: 0, progresso: 0.3 }, { nome: 'Feel Beach and Park', vendidas: 0, total: 0, progresso: 0.6 },
    { nome: 'Lavitta', vendidas: 0, total: 0, progresso: 0.85 }, { nome: 'Breeze', vendidas: 0, total: 0, progresso: 0.45 },
  ] },
  ranking: [
    { id: 'eu', nome: 'Visitante', pontos: 84, eu: true }, { id: 'a', nome: 'Ana', pontos: 176 }, { id: 'd', nome: 'Duda', pontos: 141 },
    { id: 'b', nome: 'Bruno', pontos: 119 }, { id: 'j', nome: 'Jô', pontos: 108 }, { id: 'c', nome: 'Caio', pontos: 72 }, { id: 'g', nome: 'Gabi', pontos: 66 },
  ],
};
