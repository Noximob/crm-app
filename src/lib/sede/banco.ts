/**
 * A SEDE NO BANCO — só Firestore, do jeito que gasta pouco.
 *
 *   sedePresenca/{uid}                   onde a pessoa está AGORA. Um documento, regravado por cima e
 *                                        apagado na saída: não existe histórico de ninguém, de propósito.
 *   sedeChat/{imobiliariaId}/sedeMsgs    conversa aberta (todo mundo e salas)
 *   sedeChat/dm_{uid}/sedeMsgs           caixa de cada um: a particular vai uma cópia pra cada lado
 *   sedeBolso/{uid}                      moedas e enfeites. NÃO é ponto: ponto vem do CRM (lib/jogo.ts)
 *   sedeConfig/{imobiliariaId}           liga a Sede pra equipe e diz a região
 *   usuarios/{uid}.sede*                 aparência, jeito, recado e "ficar invisível"
 *
 * Mensagem e presença têm `expira`: ligar o TTL do Firestore nesse campo, nos
 * grupos sedeMsgs e sedePresenca, e o banco se limpa sozinho.
 * Quem pode ler e gravar está em firestore.rules. As contas ficam em pendencias.ts.
 */
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { AdsLead } from '@/lib/adsLeads';
import { ehMarcacaoCircuito } from '@/lib/meetsVisitas';
import type { Msg } from '@/components/sede/Celular';
import type { Bolso, Estilo } from './bolso';
import { canalAberto, emMs, eventosDaInteracao, limparTexto, outroDoDm, vendidasPorPredio, type Evento, type LeadDaSede, type SinalDePresenca } from './pendencias';
import type { Regiao } from './regiao';
import type { SalaId, Visual } from './salas';

const semVazio = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

// ── Presença ────────────────────────────────────────────────────────────────
/** Pouco menos de um minuto: aba escondida só acorda uma vez por minuto */
const BATIMENTO_MS = 120_000;
/** Duas mudanças seguidas viram uma gravação só */
const RITMO_MS = 1_500;
export interface OndeEstou { sala?: SalaId; x?: number; z?: number; ocupado?: boolean; recado?: string; visual?: Visual; nivel?: number }
export interface Presenca { mudar: (p: OndeEstou) => void; parar: () => void }

export function entrarNaSede(uid: string, quem: { imobiliariaId: string; nome: string }, comeco: OndeEstou): Presenca {
  const ref = doc(db, 'sedePresenca', uid); let onde: OndeEstou = { sala: 'recepcao', ...comeco }; let ultima = 0; let espera: ReturnType<typeof setTimeout> | null = null; let vivo = true;
  const gravar = () => { espera = null; if (!vivo) return; ultima = Date.now(); setDoc(ref, { ...quem, ...semVazio(onde), em: serverTimestamp(), expira: Timestamp.fromMillis(Date.now() + 10 * 60_000) }).catch((e) => console.error('Sede: presença não gravou', e)); };
  const bate = setInterval(() => { if (!espera && Date.now() - ultima > BATIMENTO_MS - 2_000) gravar(); }, BATIMENTO_MS);
  gravar();
  return {
    mudar: (p) => { onde = { ...onde, ...p }; if (!espera) espera = setTimeout(gravar, Math.max(120, RITMO_MS - (Date.now() - ultima))); },
    parar: () => { if (!vivo) return; vivo = false; clearInterval(bate); if (espera) clearTimeout(espera); deleteDoc(ref).catch(() => undefined); },
  };
}
/**
 * `agora()` é a hora do SERVIDOR: relógio torto num notebook não pode fazer a
 * cidade ficar vazia. A diferença sai da volta da minha própria gravação.
 */
export function ouvirPresenca(imobiliariaId: string, uid: string, cb: (sinais: SinalDePresenca[], agora: () => number) => void): () => void {
  let desvio = 0; const agora = () => Date.now() + desvio;
  return onSnapshot(query(collection(db, 'sedePresenca'), where('imobiliariaId', '==', imobiliariaId)), (s) => {
    s.docChanges().forEach((c) => { const em = emMs(c.doc.data().em); if (c.doc.id === uid && c.type === 'modified' && !c.doc.metadata.hasPendingWrites && em) desvio = em - Date.now(); });
    cb(s.docs.map((d) => ({ id: d.id, ...d.data(), em: emMs(d.data({ serverTimestamps: 'estimate' }).em) })), agora);
  }, (e) => { console.error('Sede: não li quem está online', e); cb([], agora); });
}

// ── Conversa ────────────────────────────────────────────────────────────────
const CHAT_DURA_MS = 7 * 86_400_000;
const ULTIMAS = 60;
const msgs = (dono: string) => collection(db, 'sedeChat', dono, 'sedeMsgs');

/** As últimas 60 da casa e as 60 da minha caixa, e daí em diante só o que chega */
export function ouvirConversa(imobiliariaId: string, uid: string, cb: (m: Msg[]) => void): () => void {
  const todas = new Map<string, Msg>();
  const ouve = (dono: string) => onSnapshot(query(msgs(dono), orderBy('em', 'desc'), limit(ULTIMAS)), (s) => {
    s.docChanges().forEach((c) => {
      if (c.type === 'removed') return; const d = c.doc.data({ serverTimestamps: 'estimate' }); if (emMs(d.expira) < Date.now()) return;
      todas.set(c.doc.id, { id: c.doc.id, de: String(d.de || ''), nome: limparTexto(d.nome, 40) || 'Colega', texto: limparTexto(d.texto), canal: String(d.canal || 'geral'), em: emMs(d.em) });
    });
    cb(Array.from(todas.values()).sort((a, b) => a.em - b.em));
  }, (e) => console.error('Sede: conversa não abriu', e));
  const parar = [ouve(imobiliariaId), ouve(`dm_${uid}`)]; return () => parar.forEach((f) => f());
}
export async function mandarMensagem(eu: { uid: string; nome: string; imobiliariaId: string }, canal: string, texto: string): Promise<boolean> {
  const t = limparTexto(texto); const outro = outroDoDm(canal, eu.uid); if (!t || (!outro && !canalAberto(canal))) return false;
  const m = { imobiliariaId: eu.imobiliariaId, canal, de: eu.uid, nome: limparTexto(eu.nome, 40) || 'Colega', texto: t, em: serverTimestamp(), expira: Timestamp.fromMillis(Date.now() + CHAT_DURA_MS), ...(outro ? { para: outro } : {}) };
  try {
    if (!outro) { await addDoc(msgs(eu.imobiliariaId), m); return true; }
    const minha = doc(msgs(`dm_${eu.uid}`)); const lote = writeBatch(db); lote.set(minha, m); lote.set(doc(msgs(`dm_${outro}`), minha.id), m); await lote.commit(); return true;
  } catch (e) { console.error('Sede: mensagem não foi', e); return false; }
}

// ── Bolso ───────────────────────────────────────────────────────────────────
/** Quanto de moeda pode entrar numa gravação só. O mesmo número está em firestore.rules. */
export const TETO_MOEDAS = 500;
const GUARDA_MS = 2_000;
export async function lerBolso(uid: string): Promise<unknown> { try { const s = await getDoc(doc(db, 'sedeBolso', uid)); return s.exists() ? s.data() : null; } catch (e) { console.error('Sede: bolso não abriu', e); return null; } }
/** Junta as mudanças e grava de dois em dois segundos, não a cada moeda */
export function cofre(uid: string, imobiliariaId: string) {
  let ultimo: Bolso | null = null; let t: ReturnType<typeof setTimeout> | null = null; const ref = doc(db, 'sedeBolso', uid);
  const manda = () => {
    if (t) clearTimeout(t); t = null; const b = ultimo; ultimo = null; if (!b) return; const gravar = (x: Bolso) => setDoc(ref, { ...x, usando: semVazio(x.usando), imobiliariaId, em: serverTimestamp() });
    gravar(b).catch(async (e) => { // passou do teto (muita moeda junta): entra o que cabe, sem perder o resto do bolso
      const antes = Number(((await lerBolso(uid)) as Partial<Bolso> | null)?.moedas) || 0; if (b.moedas <= antes + TETO_MOEDAS) { console.error('Sede: bolso não gravou', e); return; }
      gravar({ ...b, moedas: antes + TETO_MOEDAS }).catch((e2) => console.error('Sede: bolso não gravou', e2));
    });
  };
  return { guardar: (b: Bolso) => { ultimo = b; if (!t) t = setTimeout(manda, GUARDA_MS); }, agora: manda };
}

// ── Aparência e configuração ────────────────────────────────────────────────
/** O que é da Sede mora no cadastro da pessoa. Ela escreve o dela; o jeito (sedeEstilo), o administrador também. */
export interface PerfilNoBanco { sedeVisual?: Visual; sedeEstilo?: Estilo; sedeRecado?: string; sedeRecadoDia?: string; sedeInvisivel?: boolean; /** abre direto na Sede ao entrar no CRM (o padrão é o modo normal) */ sedeAbrirDireto?: boolean }
export const gravarPerfil = (uid: string, p: PerfilNoBanco): Promise<boolean> => updateDoc(doc(db, 'usuarios', uid), { ...p, ...(p.sedeVisual ? { sedeVisual: semVazio(p.sedeVisual) } : {}) }).then(() => true, (e) => { console.error('Sede: cadastro não gravou', e); return false; });
/** `antes` = unidades vendidas antes de existir venda registrada no CRM; `vendidas` = antes + as assinadas */
export interface PredioDaSede { nome: string; total: number; vendidas: number; antes?: number; lat?: number; lng?: number }
export interface ConfigDaSede extends Partial<Omit<Regiao, 'predios'>> {
  ligada?: boolean;
  /** sem energia, a pessoa não pega lead na Sede. Desligado, a barra só aparece. */
  energiaTrava?: boolean;
  /** quanto cada venda assinada põe no pote de prêmios, em reais (0 = sem pote na tela) */
  potePorVenda?: number;
  predios?: PredioDaSede[];
}
export const lerConfig = async (imobiliariaId: string): Promise<ConfigDaSede | null> => { const s = await getDoc(doc(db, 'sedeConfig', imobiliariaId)); return s.exists() ? (s.data() as ConfigDaSede) : null; };
export const gravarConfig = (imobiliariaId: string, c: ConfigDaSede) => setDoc(doc(db, 'sedeConfig', imobiliariaId), { ...semVazio(c), ...(c.predios ? { predios: c.predios.map(semVazio) } : {}), imobiliariaId, em: serverTimestamp() }, { merge: true });
/** Conta de novo as vendas assinadas de cada prédio. Só o administrador grava, então roda quando ele abre a Sede. */
export async function recontarPredios(imobiliariaId: string, predios: PredioDaSede[]): Promise<PredioDaSede[]> {
  const s = await getDocs(query(collection(db, 'vendas'), where('imobiliariaId', '==', imobiliariaId))); const n = vendidasPorPredio(predios, s.docs.map((d) => d.data()));
  return predios.map((p) => ({ ...p, vendidas: Math.min(p.total, (p.antes || 0) + n[p.nome]) }));
}

// ── Lead novo ───────────────────────────────────────────────────────────────
/** Mesma regra do pop-up (components/AdsLeadCard.tsx): os escalados pra mim e, se eu estou na escala, os abertos pra todos */
export function ouvirLeadNovo(uid: string, imobiliariaId: string, cb: (l: AdsLead | null) => void): () => void {
  let meus: AdsLead[] = []; let gerais: AdsLead[] = []; let pararGerais: (() => void) | null = null; const col = collection(db, 'adsLeads');
  const avisa = () => cb([...meus, ...gerais].filter((l) => !(l as { negadoPor?: string[] }).negadoPor?.includes(uid)).sort((a, b) => emMs(b.escaladoEm) - emMs(a.escaladoEm))[0] || null);
  const lista = (s: { docs: { id: string; data: () => object }[] }) => s.docs.map((d) => ({ id: d.id, ...d.data() } as AdsLead));
  const parar = [
    onSnapshot(query(col, where('status', '==', 'escalado'), where('corretorEscalado', '==', uid)), (s) => { meus = lista(s); avisa(); }, () => { meus = []; avisa(); }),
    onSnapshot(doc(db, 'distribuicaoAds', 'config'), (s) => {
      const c = s.data(); const naEscala = !!c && c.imobiliariaId === imobiliariaId && Array.isArray(c.corretores) && c.corretores.includes(uid);
      if (naEscala && !pararGerais) pararGerais = onSnapshot(query(col, where('status', '==', 'geral'), where('imobiliariaId', '==', imobiliariaId)), (g) => { gerais = lista(g); avisa(); }, () => { gerais = []; avisa(); });
      if (!naEscala && pararGerais) { pararGerais(); pararGerais = null; gerais = []; avisa(); }
    }, () => undefined),
  ];
  return () => { parar.forEach((f) => f()); pararGerais?.(); };
}

// ── O que eu fiz hoje ───────────────────────────────────────────────────────
const JUNTOS = 20;
type Historico = { id: string; tarefasPendentes?: LeadDaSede['tarefasPendentes'] };
const deHoje = (leadId: string, desdeMs: number) => query(collection(db, 'leads', leadId, 'interactions'), where('timestamp', '>=', Timestamp.fromMillis(desdeMs)));
const emEventos = (docs: { data: (o: { serverTimestamps: 'estimate' }) => Record<string, unknown> }[], l: Historico, meuNome: string): Evento[] =>
  docs.flatMap((d) => eventosDaInteracao(d.data({ serverTimestamps: 'estimate' }), meuNome, ehMarcacaoCircuito, (id) => l.tarefasPendentes?.find((t) => t.id === id)?.type));

/** Histórico de hoje de cada cliente: uma leitura por cliente parado, mais as linhas de quem andou */
export async function lerInteracoes(leads: Historico[], meuNome: string, desdeMs: number): Promise<Record<string, Evento[]>> {
  const r: Record<string, Evento[]> = {};
  for (let i = 0; i < leads.length; i += JUNTOS) await Promise.all(leads.slice(i, i + JUNTOS).map(async (l) => {
    try { r[l.id] = emEventos((await getDocs(deHoje(l.id, desdeMs))).docs, l, meuNome); } catch { /* fica com o que já sabia */ }
  }));
  return r;
}
/** O cliente que está aberto na janela: o ponto sobe na hora em que o contato é registrado */
export const ouvirInteracoes = (l: Historico, meuNome: string, desdeMs: number, cb: (e: Evento[]) => void): (() => void) => onSnapshot(deHoje(l.id, desdeMs), (s) => cb(emEventos(s.docs, l, meuNome)), () => undefined);

/** Gente da lista fria (Ligação Ativa) com quem eu mexi hoje, na hora do primeiro contato do dia */
export function ouvirListaFria(uid: string, desdeMs: number, cb: (c: { cliente: string; ms: number }[]) => void): () => void {
  let vivo = true; const parar: (() => void)[] = []; const de = Timestamp.fromMillis(desdeMs); const achados = new Map<string, number>();
  getDocs(query(collection(db, 'ligacaoAtivaListas'), where('corretorId', '==', uid))).then((listas) => {
    if (vivo) listas.forEach((l) => ['ultimaTentativaEm', 'incluidoEm', 'descartadoEm'].forEach((campo) => parar.push(onSnapshot(query(collection(db, 'ligacaoAtivaListas', l.id, 'contatos'), where(campo, '>=', de)), (s) => {
      s.docChanges().forEach((c) => { const hoje = ((c.doc.data().eventos || []) as { tipo?: string; em?: unknown }[]).filter((e) => ['tentativa', 'crm', 'descartado'].includes(e?.tipo || '')).map((e) => emMs(e.em)).filter((ms) => ms >= desdeMs); if (hoje.length) achados.set(`lista:${c.doc.id}`, Math.min(...hoje)); });
      cb(Array.from(achados, ([cliente, ms]) => ({ cliente, ms })));
    }, () => undefined))));
  }).catch(() => undefined);
  return () => { vivo = false; parar.forEach((f) => f()); };
}
/** Leads de anúncio que eu aceitei hoje */
export const ouvirAceitosHoje = (uid: string, desdeMs: number, cb: (l: { chegouMs: number; aceitoMs: number; tempoSeg: number }[]) => void): (() => void) =>
  onSnapshot(query(collection(db, 'adsLeads'), where('aceitoEm', '>=', Timestamp.fromMillis(desdeMs))), (s) =>
    cb(s.docs.map((d) => d.data({ serverTimestamps: 'estimate' })).filter((d) => d.aceitoPor === uid).map((d) => ({ chegouMs: emMs(d.criadoEm), aceitoMs: emMs(d.aceitoEm), tempoSeg: Number(d.tempoAceiteSeg ?? Infinity) }))), () => undefined);
