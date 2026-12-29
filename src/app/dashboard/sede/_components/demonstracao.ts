/** O que aparece no modo Espelho (demonstração). Pessoas e números inventados. */
import type { DadosSede } from '@/components/sede/SedeJogo';
import { COLEGAS_DEMO } from '@/components/sede/roteiro';
import { SALAS } from '@/lib/sede/salas';
import { getDemoLeads } from '@/lib/espelho/demoData';
import { mapEtapaCircuito } from '@/lib/circuito';
import { diaDaJanete, pendenciasDosLeads, type LeadDaSede } from '@/lib/sede/pendencias';

/**
 * Os clientes da fila são os mesmos leads que o CRM do Espelho mostra, com as tarefas deles:
 * atender um abre a ficha de verdade (a do Espelho, onde nada é salvo), igual ao CRM de verdade.
 */
const leadsDoEspelho = (): LeadDaSede[] => getDemoLeads().map((l) => ({
  id: l.id, nome: l.nome, etapa: l.etapa, guardado: l.guardado, createdAt: l.createdAt, circuito: { tentativas: l.circuito?.tentativas || 0 },
  tarefasPendentes: (l.tasks || []).filter((t) => t.status === 'pendente').map((t) => ({ id: t.id, type: t.type, dueDate: t.dueDate })),
}));

export function demonstracao(agora = Date.now()): DadosSede {
  const leads = leadsDoEspelho();
  return {
    eu: 'eu', nome: 'Visitante', pontos: 84, pontosTemporada: 260, vendas: 7, metaVendas: 15, marcadas: 6,
    dia: diaDaJanete(leads, mapEtapaCircuito, agora, 0), pendencias: pendenciasDosLeads(leads, mapEtapaCircuito, agora),
    colegas: COLEGAS_DEMO, pode: SALAS.map((s) => s.id),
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
}
