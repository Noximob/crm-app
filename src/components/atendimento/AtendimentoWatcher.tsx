'use client';

/**
 * Vigia do circuito — o sistema chama o corretor NA HORA CERTA, sem perseguir.
 *
 * Comportamento:
 *  - Coisas ATRASADAS (de antes) nunca abrem pop-up sozinhas ao navegar:
 *    ficam no aviso fixo embaixo ("N atendimentos esperando — Resolver"),
 *    sempre visível em todas as telas.
 *  - Pop-up automático SÓ quando uma tarefa VENCE com o sistema aberto
 *    ("no horário abre o pop-up dizendo que ele tem aquilo pra fazer agora").
 *  - Clicou em "Resolver" → abre a fila UMA A UMA, na ordem de urgência.
 *  - Nunca interrompe quem está dentro de uma página de lead (lá quem
 *    conduz é a própria página); um pop-up por vez.
 *
 * Anti-avalanche: só leads já no ritmo (lead.circuito) ou novos de Entrada
 * (<72h). Leads antigos entram "manso", quando o corretor abrir o lead.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { collection, doc, getDocs, limit, onSnapshot, orderBy, query, updateDoc, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { usePipelineStages } from '@/context/PipelineStagesContext';
import { CADENCIAS_PADRAO, carregarCadencias, type CadenciasFunil } from '@/lib/circuito';
import { executarAcaoCircuito } from '@/lib/circuitoActions';
import { toJsDate, type TarefaPendente } from '@/lib/leadTasks';
import { contaNaDisciplina, ehNetworking } from '@/lib/funilVendas';
import { deleteLeadsComSubcolecoes } from '@/lib/leadDelete';
import { showToast } from '@/components/ui/toast';
import AtendimentoOverlay, { perguntaDoLead, type AcaoCircuito, type EstadoFluxo } from './AtendimentoOverlay';
import { QUALIFICATION_QUESTIONS } from '@/lib/qualificacao';

interface LeadDoc {
  id: string;
  nome: string;
  telefone: string;
  origem?: string;
  etapa?: string;
  userId?: string;
  createdAt?: any;
  circuito?: { tentativas?: number; desde?: any; primeiroContatoEm?: any; contatosFeitos?: number };
  tarefasPendentes?: TarefaPendente[];
  qualificacao?: Record<string, any>;
  anotacoes?: string;
  /** Marcado pelo corretor: lead que o gerente acompanha e leva pra reunião. */
  importante?: boolean;
  /** 'rede' = networking (contato do corretor): cobrado igual, mas em violeta e não se transfere */
  carteira?: string;
  origemTipo?: string;
  /** guardado na gaveta de Interesse futuro — não é cobrado */
  guardado?: boolean;
}

interface Candidato {
  lead: LeadDoc;
  estado: EstadoFluxo;
  urgencia: number;
  /** chave única da pergunta (muda quando a tarefa muda) */
  chave: string;
  /** true = veio de tarefa com horário → pode abrir sozinho quando VENCE */
  porHorario: boolean;
}

export default function AtendimentoWatcher() {
  const { currentUser, userData, isEspelhoDemo } = useAuth();
  const { normalizeEtapa } = usePipelineStages();
  const pathname = usePathname();
  const router = useRouter();

  const [leads, setLeads] = useState<LeadDoc[]>([]);
  const [snapshotChegou, setSnapshotChegou] = useState(false);
  const [cadencias, setCadencias] = useState<CadenciasFunil>(CADENCIAS_PADRAO);
  const [tick, setTick] = useState(0);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [estadoInicial, setEstadoInicial] = useState<EstadoFluxo>({ t: 'entrada' });
  const [executando, setExecutando] = useState(false);

  // Perguntas já anunciadas nesta sessão (não re-abrem sozinhas; ficam no aviso)
  const vistos = useRef<Set<string>>(new Set());
  const inicializado = useRef(false);
  // Modo fila: aberto pelo botão "Resolver" → encadeia um a um
  const modoFila = useRef(false);

  // qualificação/anotações do lead aberto (o pop-up direito)
  const [qual, setQual] = useState<Record<string, string[]>>({});
  const [anot, setAnot] = useState('');
  const [saveQual, setSaveQual] = useState<'idle' | 'salvando' | 'salvo'>('idle');
  const [saveNotas, setSaveNotas] = useState<'idle' | 'salvando' | 'salvo'>('idle');
  const qualTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notasTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ativo = !!currentUser && !isEspelhoDemo;

  // Leads do corretor (em tempo real). SEM filtro de etapa: leads ANTIGOS com
  // etapa legada também contam — o mapeamento pro circuito é feito no cliente.
  useEffect(() => {
    if (!ativo) return;
    const q = query(
      collection(db, 'leads'),
      where('userId', '==', currentUser!.uid)
    );
    const unsub = onSnapshot(q, snap => {
      setLeads(snap.docs.map(d => ({ id: d.id, ...d.data() } as LeadDoc)));
      setSnapshotChegou(true);
    }, (erro) => {
      // NUNCA engolir: se faltar índice/permissão, o vigia morreria mudo
      console.error('AtendimentoWatcher: erro no listener de leads', erro);
    });
    return () => unsub();
  }, [ativo, currentUser]);

  useEffect(() => {
    if (!ativo) return;
    carregarCadencias(userData?.imobiliariaId).then(setCadencias);
  }, [ativo, userData?.imobiliariaId]);

  // Tem lista fria? (gate do convite "bora de ligação ativa" quando tudo em dia)
  const [temListaFria, setTemListaFria] = useState(false);
  useEffect(() => {
    if (!ativo) return;
    getDocs(query(collection(db, 'ligacaoAtivaListas'), where('corretorId', '==', currentUser!.uid), limit(1)))
      .then(s => setTemListaFria(!s.empty))
      .catch(() => {});
  }, [ativo, currentUser]);

  // Relógio de 30s: é ele que percebe "a tarefa venceu AGORA"
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // Página de detalhe do lead? Lá a própria página conduz — o vigia se recolhe.
  const leadDaPagina = useMemo(() => {
    const m = (pathname || '').match(/^\/dashboard\/crm\/(?!andamento)([^/]+)\/?$/);
    return m ? m[1] : null;
  }, [pathname]);
  const emPaginaDeLead = !!leadDaPagina;
  // Telas de trabalho focado (lead, Ligação Ativa): o aviso flutuante atrapalha — fica de fora.
  // Telas que a gente usa NA FRENTE DO CLIENTE — Ayra, Materiais de apoio e
  // Calculadora (todas as abas): nem o aviso de tarefas nem pop-up de
  // atendimento podem aparecer por cima delas.
  const comCliente = ['/dashboard/ayra', '/dashboard/materiais', '/dashboard/calculadora']
    .some(p => (pathname || '').startsWith(p));
  const semAviso = emPaginaDeLead || comCliente || (pathname || '').startsWith('/dashboard/ligacao-ativa');

  // Fila de atendimentos esperando (mais urgente primeiro).
  // TODOS os leads contam — antigos sem tarefa ou com tarefa vencida ficam
  // pendentes aqui também (o aviso só conta e abre um a um; nada persegue).
  const fila = useMemo((): Candidato[] => {
    const agora = Date.now();
    void tick;
    const lista: Candidato[] = [];
    for (const lead of leads) {
      // A gaveta de Interesse futuro não é cobrada: agendar ali é opcional,
      // então não há pergunta vencida a fazer. (Networking é cobrado igual.)
      if (!contaNaDisciplina(lead)) continue;
      const etapa = normalizeEtapa(lead.etapa);
      const criadoMs = toJsDate(lead.createdAt)?.getTime() ?? 0;
      const p = perguntaDoLead(etapa, lead.tarefasPendentes || [], cadencias, agora);
      if (!p?.pendente) continue;
      const taskId = 'taskId' in p.estado ? p.estado.taskId : undefined;
      lista.push({
        lead,
        estado: p.estado,
        urgencia: etapa === 'Entrada' ? criadoMs : p.urgencia,
        chave: `${lead.id}:${taskId || p.estado.t}`,
        porHorario: !!taskId, // tem tarefa com horário marcado
      });
    }
    // ⭐ Importantes primeiro, depois os outros — cada grupo na ordem de urgência
    return lista.sort((a, b) =>
      (Number(b.lead.importante === true) - Number(a.lead.importante === true)) || a.urgencia - b.urgencia);
  }, [leads, cadencias, tick, normalizeEtapa]);

  // Ref sempre atual da fila — o encadeamento "um a um" roda em setTimeout
  // e precisa enxergar a fila DEPOIS da ação, não a do render antigo.
  const filaRef = useRef<Candidato[]>([]);
  filaRef.current = fila;

  const [historico, setHistorico] = useState<{ id: string; type: string; notes: string; timestamp: any }[]>([]);

  const abrir = useCallback((c: Candidato) => {
    const q0: Record<string, string[]> = {};
    Object.entries(c.lead.qualificacao || {}).forEach(([k, v]) => {
      q0[k] = Array.isArray(v) ? v : [v as string];
    });
    setQual(q0);
    setAnot(c.lead.anotacoes || '');
    setEstadoInicial(c.estado);
    setAbertoId(c.lead.id);
    vistos.current.add(c.chave);
    // Histórico do lead (pra pensar antes de responder) — carrega em paralelo
    setHistorico([]);
    getDocs(query(collection(db, 'leads', c.lead.id, 'interactions'), orderBy('timestamp', 'desc'), limit(30)))
      .then(snap => setHistorico(snap.docs.map(d => ({ id: d.id, ...d.data() } as any))))
      .catch(() => {});
  }, []);

  // "No horário": pop-up automático SÓ quando a pergunta vence com o app aberto.
  // O que já estava atrasado ao entrar vira aviso fixo — não persegue ninguém.
  useEffect(() => {
    if (!ativo || !snapshotChegou) return;
    if (!inicializado.current) {
      // primeira leitura da sessão: tudo que já venceu vai pro aviso, sem pop-up
      fila.forEach(c => vistos.current.add(c.chave));
      inicializado.current = true;
      return;
    }
    const novas = fila.filter(c => !vistos.current.has(c.chave));
    if (novas.length === 0) return;
    const abrivel = novas.find(c => c.porHorario);
    // marca todas como anunciadas (as que não abrem sozinhas ficam no aviso)
    novas.forEach(c => vistos.current.add(c.chave));
    if (abrivel && !abertoId && !emPaginaDeLead && !comCliente) {
      const id = setTimeout(() => abrir(abrivel), 800);
      return () => clearTimeout(id);
    }
  }, [ativo, snapshotChegou, fila, abertoId, emPaginaDeLead, comCliente, abrir]);

  const leadAberto = useMemo(() => leads.find(l => l.id === abertoId) || null, [leads, abertoId]);

  const executar = useCallback(async (acao: AcaoCircuito): Promise<boolean> => {
    if (!leadAberto || !currentUser || executando) return false;
    setExecutando(true);
    const res = await executarAcaoCircuito({
      lead: leadAberto,
      acao,
      // null → o motor busca a SUBCOLEÇÃO (verdade); o espelho do snapshot
      // pode estar um passo atrás entre duas ações encadeadas.
      pendentesAtuais: null,
      imobiliariaId: userData?.imobiliariaId || '',
      currentUid: currentUser.uid,
      autorNome: userData?.nome || '',
    });
    setExecutando(false);
    if (!res.ok) {
      showToast('Erro ao registrar a ação. Tente de novo.', 'error');
      return false;
    }
    if (res.transferiuPara && res.transferiuPara !== currentUser.uid) {
      showToast('O lead foi pro bolsão do administrador.', 'info');
    }
    return true;
  }, [leadAberto, currentUser, executando, userData?.imobiliariaId]);

  const registrarContato = useCallback((via: 'Ligação' | 'WhatsApp') => {
    if (!leadAberto) return;
    addDoc(collection(db, 'leads', leadAberto.id, 'interactions'), {
      type: via,
      notes: `${via === 'Ligação' ? '📞' : '💬'} Tentativa de contato por ${via === 'Ligação' ? 'ligação' : 'WhatsApp'}`,
      timestamp: serverTimestamp(),
      circuito: true,
      por: userData?.nome || '',
    }).catch(() => {});
  }, [leadAberto]);

  const handleToggleQual = (key: string, value: string) => {
    if (!leadAberto) return;
    setQual(prev => {
      const atual = prev[key] || [];
      let next: Record<string, string[]>;
      if (atual.includes(value)) {
        const vals = atual.filter(v => v !== value);
        next = { ...prev };
        if (vals.length === 0) delete next[key]; else next[key] = vals;
      } else {
        next = { ...prev, [key]: [...atual, value] };
      }
      setSaveQual('salvando');
      if (qualTimer.current) clearTimeout(qualTimer.current);
      qualTimer.current = setTimeout(() => {
        // Carimbo: sem ele dá pra saber SE tem qualificação, nunca QUANDO foi
        // preenchida (nem se foi antes ou depois do meet).
        updateDoc(doc(db, 'leads', leadAberto.id), {
          qualificacao: next,
          qualificadoEm: serverTimestamp(),
          qualificadoPor: currentUser?.uid || null,
          qualificadoPorNome: userData?.nome || null,
        })
          .then(() => { setSaveQual('salvo'); setTimeout(() => setSaveQual(s => s === 'salvo' ? 'idle' : s), 2000); })
          .catch(() => setSaveQual('idle'));
      }, 600);
      return next;
    });
  };

  const handleAnot = (v: string) => {
    if (!leadAberto) return;
    setAnot(v);
    setSaveNotas('salvando');
    if (notasTimer.current) clearTimeout(notasTimer.current);
    notasTimer.current = setTimeout(() => {
      updateDoc(doc(db, 'leads', leadAberto.id), {
        anotacoes: v,
        anotadoEm: serverTimestamp(),
        anotadoPor: currentUser?.uid || null,
        anotadoPorNome: userData?.nome || null,
      })
        .then(() => { setSaveNotas('salvo'); setTimeout(() => setSaveNotas(s => s === 'salvo' ? 'idle' : s), 2000); })
        .catch(() => setSaveNotas('idle'));
    }, 800);
  };

  /** Marca/desmarca "Importante" — grava na hora (é um clique só, sem debounce). */
  const handleToggleImportante = () => {
    if (!leadAberto) return;
    const novo = !leadAberto.importante;
    updateDoc(doc(db, 'leads', leadAberto.id), { importante: novo })
      .then(() => showToast(novo ? '⭐ Marcado como importante — o gerente vê na lista.' : 'Desmarcado.', novo ? 'success' : 'info'))
      .catch(() => showToast('Não foi possível salvar — tente de novo.', 'error'));
  };

  const abrirFila = () => {
    modoFila.current = true;
    // Nunca abre o lead da própria página (lá quem conduz é a página)
    const primeiro = fila.find(c => c.lead.id !== abertoId && c.lead.id !== leadDaPagina);
    if (primeiro) abrir(primeiro);
  };

  if (!ativo) return null;

  const esperando = fila.length;

  return (
    <>
      {/* Tudo em dia? Em vez de só "tudo em dia", empurra pra prospecção na Ligação Ativa 📞 */}
      {esperando === 0 && snapshotChegou && !abertoId && !semAviso && (
        <button
          onClick={() => router.push('/dashboard/ligacao-ativa')}
          className="fixed z-[60] bottom-20 lg:bottom-6 right-4 lg:right-6 flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-2xl border border-[#E8C547]/50 bg-[#201c2e]/95 backdrop-blur-sm shadow-[0_0_30px_-6px_rgba(232,197,71,0.5),0_18px_44px_-14px_rgba(0,0,0,0.9)] hover:bg-[#E8C547]/[0.08] hover:scale-[1.03] active:scale-[0.97] transition-all animate-[pulse_2s_ease-in-out_infinite]"
          title="Nenhum atendimento pendente — hora de prospectar e gerar lead novo!"
        >
          <span className="text-[16px]">☎️</span>
          <span className="text-left leading-tight">
            <span className="block text-[12.5px] font-extrabold text-[#FFE9A6] uppercase tracking-wide">Tudo em dia! Bora prospectar</span>
            <span className="block text-[11.5px] font-bold text-white/80">{temListaFria ? 'Ligação ativa — puxar mais leads →' : 'Abrir a Ligação Ativa →'}</span>
          </span>
        </button>
      )}

      {/* Aviso fixo — CHAMATIVO: tem atendimento atrasado esperando.
          Fica de fora das telas de trabalho focado (detalhes do lead e Ligação Ativa). */}
      {esperando > 0 && !abertoId && !semAviso && (
        <button
          onClick={abrirFila}
          className="fixed z-[60] bottom-20 lg:bottom-6 right-4 lg:right-6 flex items-center gap-3 pl-4 pr-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF1E56] to-[#A50D38] border border-[#FF7A97]/60 shadow-[0_0_36px_-4px_rgba(255,30,86,0.75),0_18px_44px_-14px_rgba(0,0,0,0.9)] hover:brightness-110 hover:scale-[1.03] active:scale-[0.97] transition-all animate-[pulse_1.6s_ease-in-out_infinite]"
          title="Abre os atendimentos um a um, na ordem de urgência"
        >
          <span className="relative grid place-items-center h-8 w-8 rounded-xl bg-white/15 border border-white/25 shrink-0">
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#E8C547] text-[#171203] text-[11px] font-black grid place-items-center shadow-[0_0_10px_rgba(232,197,71,0.8)]">
              {esperando}
            </span>
            <span className="text-[16px]">🔔</span>
          </span>
          <span className="text-left leading-tight">
            <span className="block text-[13px] font-extrabold text-white uppercase tracking-wide">
              {esperando === 1 ? 'Atendimento esperando!' : `${esperando} atendimentos esperando!`}
            </span>
            <span className="block text-[11.5px] font-bold text-[#FFD3DE]">Resolver agora →</span>
          </span>
        </button>
      )}

      {leadAberto && (
        <AtendimentoOverlay
          // key por lead: trocar de lead no "próxima →" REMONTA o overlay,
          // zerando pilha/estado/chips do lead anterior (senão vazam pro próximo).
          key={abertoId}
          aberto={!!abertoId}
          estadoInicial={estadoInicial}
          nome={leadAberto.nome}
          telefone={leadAberto.telefone}
          origem={leadAberto.origem}
          tasks={leadAberto.tarefasPendentes || []}
          cadencias={cadencias}
          executando={executando}
          isDemo={false}
          executar={executar}
          registrarContato={registrarContato}
          historico={historico}
          etapaAtual={normalizeEtapa(leadAberto.etapa)}
          rodizioPrimeiroContato={(() => {
            const e = normalizeEtapa(leadAberto.etapa);
            if ((e !== 'Entrada' && e !== 'Em Contato') || leadAberto.circuito?.primeiroContatoEm) return null;
            return { tentativas: leadAberto.circuito?.tentativas || 0 };
          })()}
          onFecharX={() => {
            modoFila.current = false;
            setAbertoId(null);
            const nome = (leadAberto.nome || 'O lead').split(' ')[0];
            showToast(`⚠️ ${nome} ficou sem encaminhamento — segue no aviso aí embaixo.`, 'info');
          }}
          onPular={fila.length > 1 ? () => {
            // Não dá pra resolver agora: anda pro PRÓXIMO na ordem da fila (dá a
            // volta), deixando este em aberto — segue no aviso pra resolver depois.
            modoFila.current = true;
            const f = filaRef.current.filter(c => c.lead.id !== leadDaPagina);
            const idx = f.findIndex(c => c.lead.id === leadAberto.id);
            const proximo = f[(idx + 1) % f.length] ?? f[0];
            if (proximo && proximo.lead.id !== leadAberto.id) abrir(proximo);
            else { setAbertoId(null); showToast('Esse é o único atendimento esperando — segue no aviso.', 'info'); }
          } : undefined}
          onAnterior={(() => {
            // Volta pro atendimento de ANTES na ordem da fila (o par do "próxima →").
            // Só aparece quando tem um antes; o que já foi resolvido saiu da fila.
            const f = fila.filter(c => c.lead.id !== leadDaPagina);
            if (f.findIndex(c => c.lead.id === leadAberto.id) <= 0) return undefined;
            return () => {
              modoFila.current = true;
              const g = filaRef.current.filter(c => c.lead.id !== leadDaPagina);
              const idx = g.findIndex(c => c.lead.id === leadAberto.id);
              const anterior = idx > 0 ? g[idx - 1] : undefined;
              if (anterior) abrir(anterior);
            };
          })()}
          onConcluido={(msg) => {
            setAbertoId(null);
            if (msg) showToast(msg, 'success');
            // Modo fila: emenda no próximo da ordem (um a um, até zerar)
            if (modoFila.current) {
              const resolvidoId = leadAberto.id;
              setTimeout(() => {
                const proximo = filaRef.current.find(c => c.lead.id !== resolvidoId && c.lead.id !== leadDaPagina);
                if (proximo) abrir(proximo);
                else modoFila.current = false;
              }, 700);
            }
          }}
          qualGroups={QUALIFICATION_QUESTIONS}
          qualifications={qual}
          onToggleQual={handleToggleQual}
          saveQual={saveQual}
          anotacoes={anot}
          onChangeAnotacoes={handleAnot}
          saveNotas={saveNotas}
          importante={!!leadAberto.importante}
          onToggleImportante={handleToggleImportante}
          networking={ehNetworking(leadAberto)}
          onApagar={async () => {
            // Networking não vai pro bolsão: apaga de vez (lead + tarefas + histórico)
            try {
              await deleteLeadsComSubcolecoes([leadAberto.id]);
              return true;
            } catch (e) {
              console.error('apagar networking:', e);
              showToast('Não foi possível apagar — tente de novo.', 'error');
              return false;
            }
          }}
        />
      )}
    </>
  );
}
