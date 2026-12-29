/** O que aparece no modo Espelho (demonstração). Pessoas e números inventados. */
import type { DadosSede } from '@/components/sede/SedeJogo';
import { COLEGAS_DEMO } from '@/components/sede/roteiro';
import { SALAS } from '@/lib/sede/salas';

export const DEMONSTRACAO: DadosSede = {
  eu: 'eu', nome: 'Visitante', pontos: 84, pontosTemporada: 260, vendas: 7, metaVendas: 15, marcadas: 6,
  dia: { atrasadas: 3, marquei: 0 }, colegas: COLEGAS_DEMO, pode: SALAS.map((s) => s.id),
  ranking: [
    { id: 'eu', nome: 'Visitante', pontos: 84, eu: true }, { id: 'a', nome: 'Ana', pontos: 176 }, { id: 'd', nome: 'Duda', pontos: 141 },
    { id: 'b', nome: 'Bruno', pontos: 119 }, { id: 'j', nome: 'Jô', pontos: 108 }, { id: 'c', nome: 'Caio', pontos: 72 }, { id: 'g', nome: 'Gabi', pontos: 66 },
  ],
};
