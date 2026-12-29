/**
 * O JOGO — leitura do CRM e gravação do placar semanal.
 *
 * Coleção `jogoSemanas/{imobiliariaId}_{inicio}`:
 *   { imobiliariaId, inicio, fim, contagens: { [uid]: Contagem }, ultimaVenda: { [uid]: dia }, recalculadoEm }
 * Guarda só CONTAGENS; o ponto sai de JOGADAS (jogo.ts). Mudou um peso, o placar
 * inteiro acompanha sem reprocessar nada.
 *
 * Mesmo padrão do Meets & Visitas: quem abre a tela dispara o recálculo e a
 * trava de 1 hora no doc impede estouro de leitura.
 *
 * DE QUEM É O PONTO:
 *  - contato: de quem fez (campo `por` da interação; sem ele, do dono do cliente);
 *  - marcação, visita, proposta e venda: do dono do cliente. Lead descartado vai
 *    pra conta da casa, então aí vale quem descartou;
 *  - visita/reunião feita: o colega convidado (convidadosIds) ganha também.
 */
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ETAPA_NEGOCIACAO, TIPO_TAREFA_MEET, TIPO_TAREFA_VISITA } from '@/lib/circuito';
import { ehMarcacaoCircuito } from '@/lib/meetsVisitas';
import { contar, feitosVazios, fimMs, inicioMs, ymd, type Contagem, type Feitos, type Janela } from '@/lib/jogo';

export interface SemanaDoJogo extends Janela {
  id: string;
  contagens: Record<string, Contagem>;
  /** dia da última venda assinada de cada um (sem valor, sem cliente) */
  ultimaVenda?: Record<string, string>;
  recalculadoEm?: unknown;
}

const UMA_HORA = 60 * 60 * 1000;
const CHUNK = 25;
const TIPOS_CONTATO = ['Follow-up', 'Ligação', 'WhatsApp', 'Contato'];

const ms = (t: any): number =>
  t?.toMillis ? t.toMillis() : typeof t?.seconds === 'number' ? t.seconds * 1000 : t instanceof Date ? t.getTime() : typeof t === 'string' ? Date.parse(t) || 0 : 0;

export const idSemana = (imobiliariaId: string, s: Janela) => `${imobiliariaId}_${s.inicio}`;

async function emLotes<T>(itens: T[], fn: (x: T) => Promise<void>) {
  for (let i = 0; i < itens.length; i += CHUNK) await Promise.all(itens.slice(i, i + CHUNK).map(fn));
}

/** Lê o CRM e conta o que cada corretor fez na semana. */
export async function contarSemana(imobiliariaId: string, semana: Janela): Promise<Record<string, Contagem>> {
  const de = Timestamp.fromMillis(inicioMs(semana.inicio));
  const ate = Timestamp.fromMillis(fimMs(semana.fim));
  const daCasa = where('imobiliariaId', '==', imobiliariaId);

  const [leadsSnap, usuariosSnap, vendasSnap, adsSnap, listasSnap] = await Promise.all([
    getDocs(query(collection(db, 'leads'), daCasa)),
    getDocs(query(collection(db, 'usuarios'), daCasa)),
    getDocs(query(collection(db, 'vendas'), daCasa)),
    getDocs(query(collection(db, 'adsLeads'), where('aceitoEm', '>=', de), where('aceitoEm', '<=', ate))),
    getDocs(query(collection(db, 'ligacaoAtivaListas'), daCasa)),
  ]);

  const feitos: Record<string, Feitos> = {};
  const de_ = (uid: string): Feitos => (feitos[uid] ||= feitosVazios());

  // nome → uid, só quando o nome é único (dois "João" não podem trocar ponto)
  const porNome = new Map<string, string | null>();
  usuariosSnap.forEach((u) => {
    const nome = String(u.data().nome || '').trim();
    if (nome) porNome.set(nome, porNome.has(nome) ? null : u.id);
  });

  await emLotes(leadsSnap.docs, async (leadDoc) => {
    const lead = leadDoc.data() as any;
    const dono: string | undefined = lead.descartadoPor || lead.userId;
    if (!dono) return;

    for (const t of lead.tarefasPendentes || []) {
      const vence = ms(t?.dueDate);
      if (vence && lead.userId) de_(lead.userId).tarefas.push({ venceMs: vence, fechadaMs: null });
    }
    for (const h of lead.etapasHist || []) {
      if (h?.para === ETAPA_NEGOCIACAO && ms(h.em)) de_(dono).propostas.push({ cliente: leadDoc.id, ms: ms(h.em) });
    }

    const [interSnap, fechadasSnap] = await Promise.all([
      getDocs(query(collection(db, 'leads', leadDoc.id, 'interactions'), where('timestamp', '>=', de), where('timestamp', '<=', ate))),
      getDocs(query(collection(db, 'leads', leadDoc.id, 'tarefas'), where('finalizadaEm', '>=', de))),
    ]);

    let realizou = false;
    for (const i of interSnap.docs) {
      const d = i.data() as any;
      const quando = ms(d.timestamp);
      const tipo = String(d.type || '');
      const notas = String(d.notes || '');
      if (/^✅ (Meet realizado|Visita realizada)/.test(notas)) {
        realizou = true;
        de_(dono).fezMs.push(quando);
      } else if (ehMarcacaoCircuito(tipo, notas)) {
        de_(dono).marcouMs.push(quando);
      } else if (tipo === 'Tarefa Agendada' && d.taskId) {
        const t = await getDoc(doc(db, 'leads', leadDoc.id, 'tarefas', String(d.taskId)));
        if ([TIPO_TAREFA_MEET, TIPO_TAREFA_VISITA].includes(t.data()?.type)) de_(dono).marcouMs.push(quando);
      }
      // "☎️" = histórico importado da lista fria: já contou lá na lista
      if (TIPOS_CONTATO.includes(tipo) && !notas.startsWith('☎️')) {
        de_(porNome.get(String(d.por || '').trim()) || dono).contatos.push({ cliente: leadDoc.id, ms: quando });
      }
    }

    fechadasSnap.forEach((t) => {
      const d = t.data() as any;
      const fechada = ms(d.finalizadaEm);
      if (ms(d.dueDate)) de_(dono).tarefas.push({ venceMs: ms(d.dueDate), fechadaMs: fechada });
      if (realizou && /conclu/i.test(String(d.status)) && [TIPO_TAREFA_MEET, TIPO_TAREFA_VISITA].includes(d.type)) {
        for (const uid of d.convidadosIds || []) if (uid !== dono) de_(uid).fezMs.push(fechada);
      }
    });
  });

  // Ligação Ativa: cada tentativa, inclusão ou descarte é um contato com aquela pessoa
  await emLotes(listasSnap.docs, async (lista) => {
    const uid = lista.data().corretorId as string | undefined;
    if (!uid) return;
    const col = collection(db, 'ligacaoAtivaListas', lista.id, 'contatos');
    const snaps = await Promise.all(['ultimaTentativaEm', 'incluidoEm', 'descartadoEm'].map((c) => getDocs(query(col, where(c, '>=', de)))));
    const vistos = new Set<string>();
    for (const s of snaps) s.forEach((c) => {
      if (vistos.has(c.id)) return;
      vistos.add(c.id);
      for (const ev of (c.data() as any).eventos || []) {
        if (['tentativa', 'crm', 'descartado'].includes(ev?.tipo) && ms(ev.em)) de_(uid).contatos.push({ cliente: `lista:${c.id}`, ms: ms(ev.em) });
      }
    });
  });

  adsSnap.forEach((a) => {
    const d = a.data() as any;
    if (d.imobiliariaId !== imobiliariaId || !d.aceitoPor) return;
    de_(d.aceitoPor).leadsAceitos.push({ chegouMs: ms(d.criadoEm), aceitoMs: ms(d.aceitoEm), tempoSeg: Number(d.tempoAceiteSeg ?? Infinity) });
  });
  vendasSnap.forEach((v) => {
    const d = v.data() as any;
    if (d.status === 'assinada' && d.corretorUid) de_(d.corretorUid).vendas.push(String(d.dataVenda || ''));
  });

  const agora = Date.now();
  return Object.fromEntries(Object.entries(feitos).map(([uid, f]) => [uid, contar(f, semana, agora)]));
}

/**
 * Mantém o placar da temporada em dia:
 *  - semana corrente: recalcula se o último cálculo passou de 1 hora;
 *  - semana que já fechou: recalcula UMA vez depois do fim (pega o domingo) e,
 *    se uma venda dela foi confirmada depois, recalcula de novo.
 * Falha silenciosa: o placar só fica um pouco defasado.
 */
export async function atualizarPlacar(imobiliariaId: string, semanas: Janela[], salvas: SemanaDoJogo[]): Promise<void> {
  const hoje = ymd(new Date());
  const porInicio = new Map(salvas.map((s) => [s.inicio, s]));
  let vendas: { uid: string; data: string }[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'vendas'), where('imobiliariaId', '==', imobiliariaId)));
    vendas = snap.docs.map((d) => d.data() as any).filter((v) => v.status === 'assinada' && v.corretorUid)
      .map((v) => ({ uid: String(v.corretorUid), data: String(v.dataVenda || '') }));
  } catch { /* sem vendas, segue */ }
  const ultimaVenda: Record<string, string> = {};
  for (const v of vendas) if (v.data <= hoje && v.data > (ultimaVenda[v.uid] || '')) ultimaVenda[v.uid] = v.data;

  for (const s of semanas) {
    if (s.inicio > hoje) break;
    const salva = porInicio.get(s.inicio);
    const ultimo = ms(salva?.recalculadoEm);
    const corrente = hoje <= s.fim;
    const nVendas = vendas.filter((v) => v.data >= s.inicio && v.data <= s.fim).length;
    const nSalvas = Object.values(salva?.contagens || {}).reduce((n, c) => n + (Number(c?.venda) || 0), 0);
    const emDia = corrente ? Date.now() - ultimo < UMA_HORA : ultimo > fimMs(s.fim);
    if (salva && emDia && nVendas === nSalvas) continue;
    try {
      const contagens = await contarSemana(imobiliariaId, s);
      // sem merge: se alguém saiu da contagem, a sobra antiga não pode ficar
      await setDoc(doc(db, 'jogoSemanas', idSemana(imobiliariaId, s)), {
        imobiliariaId, inicio: s.inicio, fim: s.fim, contagens, ultimaVenda, recalculadoEm: serverTimestamp(),
      });
    } catch (e) {
      console.error('atualizarPlacar: falha silenciosa', e);
    }
  }
}
