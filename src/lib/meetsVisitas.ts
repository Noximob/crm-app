/**
 * Contagem automática do placar Meets & Visitas a partir do CRM.
 *
 * REGRA (decidida em 22/07/2026): o placar conta a PRODUÇÃO da semana — quando
 * o corretor MARCOU o meet/visita (data da ação no CRM), não a data em que o
 * compromisso vai acontecer. Marcou 3 meets essa semana pra acontecerem na
 * outra? Placar desta semana +3. Remarcação NÃO conta de novo; cancelar depois
 * não desconta (o esforço de marcar aconteceu).
 *
 * Fonte: as INTERAÇÕES da linha do tempo (têm o timestamp exato da ação):
 *  - do circuito: type 'Meet'/'Visita' com notes "📅 Meet marcado"/"🏠 Visita
 *    marcada" (remarcações têm "remarcad" e ficam de fora);
 *  - manuais: type 'Tarefa Agendada' cujo taskId aponta pra uma tarefa de
 *    Meet/Visita (o modal de agenda grava assim).
 * Nenhum índice composto necessário; o intervalo é filtrado no cliente.
 *
 * Fonte única usada pela Área do administrador (recalcular/modo automático) e
 * pelo auto-refresh silencioso da home.
 */
import { collection, doc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { TIPO_TAREFA_MEET, TIPO_TAREFA_VISITA } from '@/lib/circuito';

/**
 * Interação de marcação do circuito? "Meet marcado"/"Visita marcada" CONTA;
 * "remarcado/remarcada" (não veio → remarcou) NÃO conta — só marcação nova.
 * A observação livre do corretor (depois do '📝') é ignorada na checagem, senão
 * uma obs tipo "cliente remarcada do feriado" derrubaria uma marcação nova.
 */
export const ehMarcacaoCircuito = (type: string, notes: string) => {
  if (type !== TIPO_TAREFA_MEET && type !== TIPO_TAREFA_VISITA) return false;
  const prefixo = notes.split('📝')[0]; // só o texto gerado pelo circuito
  return /marcad/i.test(prefixo) && !/remarcad/i.test(prefixo);
};

const tsToDate = (t: any): Date | null =>
  t?.toDate ? t.toDate() : (typeof t?.seconds === 'number' ? new Date(t.seconds * 1000) : null);

export interface PeriodoMeetsLite {
  id: string;
  inicio: string; // YYYY-MM-DD
  fim: string; // YYYY-MM-DD
  automatico?: boolean;
  recalculadoEm?: any;
}

const dateToYmd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Conta os meets/visitas MARCADOS dentro do período (data da ação), por corretor. */
export async function contarMeetsVisitasDoCrm(
  imobiliariaId: string,
  periodo: { inicio: string; fim: string }
): Promise<Record<string, number>> {
  const leadsSnap = await getDocs(
    query(collection(db, 'leads'), where('imobiliariaId', '==', imobiliariaId))
  );
  const leads = leadsSnap.docs
    .map((d) => ({ id: d.id, userId: (d.data() as any).userId as string | undefined }))
    .filter((l): l is { id: string; userId: string } => !!l.userId);

  const contadores: Record<string, number> = {};
  const CHUNK = 25; // lotes paralelos p/ não estourar conexões
  for (let i = 0; i < leads.length; i += CHUNK) {
    const lote = leads.slice(i, i + CHUNK);
    await Promise.all(
      lote.map(async (lead) => {
        // ids das tarefas Meet/Visita do lead — validam as marcações manuais ('Tarefa Agendada')
        const [tarefasSnap, interSnap] = await Promise.all([
          getDocs(query(collection(db, 'leads', lead.id, 'tarefas'), where('type', 'in', [TIPO_TAREFA_VISITA, TIPO_TAREFA_MEET]))),
          getDocs(query(collection(db, 'leads', lead.id, 'interactions'), where('type', 'in', [TIPO_TAREFA_MEET, TIPO_TAREFA_VISITA, 'Tarefa Agendada']))),
        ]);
        const idsMeetVisita = new Set(tarefasSnap.docs.map((t) => t.id));
        let n = 0;
        interSnap.forEach((i) => {
          const d = i.data() as any;
          const quando = tsToDate(d.timestamp);
          if (!quando) return;
          const ymd = dateToYmd(quando);
          if (ymd < periodo.inicio || ymd > periodo.fim) return;
          const type = String(d.type || '');
          const notes = String(d.notes || '');
          const conta = type === 'Tarefa Agendada'
            ? !!d.taskId && idsMeetVisita.has(d.taskId)
            : ehMarcacaoCircuito(type, notes);
          if (conta) n++;
        });
        if (n > 0) contadores[lead.userId] = (contadores[lead.userId] || 0) + n;
      })
    );
  }
  return contadores;
}

/** Recalcula e grava os contadores do período (+ recalculadoEm, a trava do auto-refresh). */
export async function recalcularPeriodoMeets(
  imobiliariaId: string,
  periodo: PeriodoMeetsLite
): Promise<Record<string, number>> {
  const contadores = await contarMeetsVisitasDoCrm(imobiliariaId, periodo);
  await setDoc(
    doc(db, 'meetsVisitas', periodo.id),
    { contadores, recalculadoEm: serverTimestamp() },
    { merge: true }
  );
  return contadores;
}

/** Uma MARCAÇÃO que entrou na conta do placar — pra auditoria do admin. */
export interface AgendamentoContado {
  leadId: string;
  leadNome: string;
  tipo: string; // 'Meet' | 'Visita'
  /** Quando o corretor MARCOU (a data que conta no placar) */
  marcouMs: number;
  /** Pra quando ficou marcado (dueDate da tarefa), se conhecido */
  eventoMs: number | null;
  status: string; // status atual da tarefa ('pendente' | 'concluída' | 'cancelada' | '—')
  descricao: string;
}

/**
 * Lista as MARCAÇÕES de UM corretor: as que CONTAM no período (mesma regra do
 * contarMeetsVisitasDoCrm — pela data em que MARCOU) e as feitas fora do
 * período — pra matar a dúvida "cadê o meet do fulano?" (ex.: meet marcado
 * semana passada pra acontecer nesta conta na semana em que foi marcado).
 */
export async function listarAgendamentosDoCorretor(
  imobiliariaId: string,
  corretorId: string,
  periodo: { inicio: string; fim: string }
): Promise<{ dentro: AgendamentoContado[]; fora: AgendamentoContado[] }> {
  const leadsSnap = await getDocs(query(
    collection(db, 'leads'),
    where('imobiliariaId', '==', imobiliariaId),
    where('userId', '==', corretorId)
  ));
  const dentro: AgendamentoContado[] = [];
  const fora: AgendamentoContado[] = [];
  const CHUNK = 25;
  const docs = leadsSnap.docs;
  for (let i = 0; i < docs.length; i += CHUNK) {
    await Promise.all(docs.slice(i, i + CHUNK).map(async (leadDoc) => {
      const leadNome = String((leadDoc.data() as any).nome || 'Sem nome');
      const [tarefasSnap, interSnap] = await Promise.all([
        getDocs(query(collection(db, 'leads', leadDoc.id, 'tarefas'), where('type', 'in', [TIPO_TAREFA_VISITA, TIPO_TAREFA_MEET]))),
        getDocs(query(collection(db, 'leads', leadDoc.id, 'interactions'), where('type', 'in', [TIPO_TAREFA_MEET, TIPO_TAREFA_VISITA, 'Tarefa Agendada']))),
      ]);
      const tarefas = new Map(tarefasSnap.docs.map((t) => {
        const d = t.data() as any;
        return [t.id, { type: String(d.type || ''), dueMs: tsToDate(d.dueDate)?.getTime() ?? null, status: String(d.status || 'pendente') }] as const;
      }));
      interSnap.forEach((i) => {
        const d = i.data() as any;
        const quando = tsToDate(d.timestamp);
        if (!quando) return;
        const type = String(d.type || '');
        const notes = String(d.notes || '');
        const tarefa = d.taskId ? tarefas.get(d.taskId) : undefined;
        const conta = type === 'Tarefa Agendada' ? !!tarefa : ehMarcacaoCircuito(type, notes);
        if (!conta) return;
        const item: AgendamentoContado = {
          leadId: leadDoc.id,
          leadNome,
          tipo: type === 'Tarefa Agendada' ? (tarefa?.type || 'Meet/Visita') : type,
          marcouMs: quando.getTime(),
          eventoMs: tarefa?.dueMs ?? null,
          status: tarefa?.status ?? '—',
          descricao: notes,
        };
        const ymd = dateToYmd(quando);
        if (ymd >= periodo.inicio && ymd <= periodo.fim) dentro.push(item);
        else fora.push(item);
      });
    }));
  }
  dentro.sort((a, b) => a.marcouMs - b.marcouMs);
  // fora: as mais recentes primeiro (interessam as marcações perto do período)
  fora.sort((a, b) => b.marcouMs - a.marcouMs);
  return { dentro, fora: fora.slice(0, 20) };
}

const UMA_HORA_MS = 60 * 60 * 1000;

/**
 * Garante que existe um período cobrindo HOJE: se não houver, cria a semana
 * atual (segunda → domingo) já no modo automático e conta na hora.
 * - ID determinístico ({imobiliariaId}_{inicio}) + setDoc merge → dois usuários
 *   abrindo a home ao mesmo tempo não criam duplicata.
 * - Se o admin criou um período custom que sobrepõe a semana, respeita e não cria.
 */
export async function garantirPeriodoSemanaAtual(
  imobiliariaId: string,
  periodos: PeriodoMeetsLite[]
): Promise<void> {
  const hoje = new Date();
  const hojeYmd = dateToYmd(hoje);
  if (periodos.some((p) => p.inicio && p.fim && p.inicio <= hojeYmd && hojeYmd <= p.fim)) return;

  const seg = new Date(hoje);
  seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7));
  const dom = new Date(seg);
  dom.setDate(seg.getDate() + 6);
  const inicio = dateToYmd(seg);
  const fim = dateToYmd(dom);
  // Não sobrepor nenhum período existente (intervalos [a1,a2]/[b1,b2] cruzam se a1<=b2 && b1<=a2)
  if (periodos.some((p) => p.inicio && p.fim && inicio <= p.fim && p.inicio <= fim)) return;

  const id = `${imobiliariaId}_${inicio}`;
  try {
    await setDoc(
      doc(db, 'meetsVisitas', id),
      { imobiliariaId, inicio, fim, contadores: {}, automatico: true, autoCriado: true, createdAt: serverTimestamp() },
      { merge: true }
    );
    await recalcularPeriodoMeets(imobiliariaId, { id, inicio, fim, automatico: true });
  } catch (e) {
    console.error('garantirPeriodoSemanaAtual: falha silenciosa', e);
  }
}

/**
 * Auto-refresh silencioso do placar: recalcula períodos AUTOMÁTICOS e ATIVOS
 * cujo último recálculo passou de 1 hora. Qualquer tela pode chamar (a home
 * chama ao carregar); erros são engolidos — o placar só fica um pouco defasado.
 * A trava `recalculadoEm` evita estouro de leitura: no máximo 1 recálculo/hora
 * por período, independente de quantos corretores abrirem a home.
 */
export async function autoRecalcularMeetsVisitas(
  imobiliariaId: string,
  periodos: PeriodoMeetsLite[]
): Promise<void> {
  const hoje = dateToYmd(new Date());
  for (const p of periodos) {
    if (!p?.automatico) continue;
    if (!p.inicio || !p.fim || !(p.inicio <= hoje && hoje <= p.fim)) continue;
    const r = p.recalculadoEm as { toMillis?: () => number; seconds?: number } | undefined;
    const ultMs = r?.toMillis ? r.toMillis() : (typeof r?.seconds === 'number' ? r.seconds * 1000 : 0);
    if (Date.now() - ultMs < UMA_HORA_MS) continue;
    try {
      await recalcularPeriodoMeets(imobiliariaId, p);
    } catch (e) {
      console.error('autoRecalcularMeetsVisitas: falha silenciosa', e);
    }
  }
}
