/**
 * DO CRM PRA SEDE — transforma os meus clientes no que a cidade mostra: quem
 * está na rua, o que a Janete manda fazer, a energia e o ponto que acabou de sair.
 * Regra pura (sem banco e sem tela): `node src/lib/__tests__/sede.test.mjs`.
 * Quem lê e grava no Firestore é banco.ts.
 */
import { contar, inicioMs, JOGADAS, nivelDe, somar, ymd, type Contagem, type Feitos, type Janela } from '../jogo';
import { ESTILOS, contatosQueValem, energiaCom, type Estilo } from './bolso';
import type { Dia } from './gerente';
import type { Colega } from './mundo';
import type { Regiao } from './regiao';
import type { Pendencia, Perfil } from './rua';
import { MUNDO, SALAS, visualValido, type Permissao, type SalaId } from './salas';

const H = 3_600_000;
/** Lead de Entrada que ninguém tentou falar conta como novo por três dias */
export const NOVO_ATE = 72 * H;
/** Reunião e visita têm duas horas pra acontecer antes de virar atraso */
export const FOLGA_VISITA = 2 * H;

/** Timestamp do Firestore, {seconds}, Date, texto ou número → milissegundos (0 = não tem) */
export function emMs(t: unknown): number {
  const x = t as { toMillis?: () => number; seconds?: number } | null | undefined;
  if (!x) return 0;
  if (typeof x === 'number') return x;
  if (typeof x.toMillis === 'function') return x.toMillis();
  if (typeof x.seconds === 'number') return x.seconds * 1000;
  if (t instanceof Date) return t.getTime() || 0;
  return typeof t === 'string' ? Date.parse(t) || 0 : 0;
}

// ── Os meus clientes ────────────────────────────────────────────────────────
export interface LeadDaSede {
  id: string; nome?: string; etapa?: string; guardado?: unknown; createdAt?: unknown;
  tarefasPendentes?: { id?: string; type?: string; dueDate?: unknown }[];
  etapasHist?: { para?: string; em?: unknown }[];
  circuito?: { tentativas?: number; contatosFeitos?: number; primeiroContatoEm?: unknown };
}
/** Com `perfil`, a rua não precisa adivinhar pelo prazo quem é o cliente */
export interface PendenciaDoCrm extends Pendencia { perfil?: Perfil }
type Normalizar = (etapa: string | undefined) => string;

/** Compara texto sem acento e sem maiúscula */
const chave = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const curto = (n: string | undefined, max = 22) => { const t = (n || '').trim().replace(/\s+/g, ' ') || 'Sem nome'; return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t; };
const aberto = (l: LeadDaSede, n: Normalizar) => l.guardado !== true && !['Fechamento', 'Descartado'].includes(n(l.etapa));
const tarefas = (l: LeadDaSede) => (Array.isArray(l.tarefasPendentes) ? l.tarefasPendentes : [])
  .map((t) => ({ ms: emMs(t?.dueDate), encontro: t?.type === 'Meet' || t?.type === 'Visita' })).filter((t) => t.ms > 0).sort((a, b) => a.ms - b.ms);
const venceu = (t: { ms: number; encontro: boolean }, agora: number) => t.ms + (t.encontro ? FOLGA_VISITA : 0) < agora;
const faz = (ms: number) => { const min = Math.floor(ms / 60_000); if (min < 60) return `há ${Math.max(1, min)} min`; const h = Math.floor(min / 60); if (h < 24) return `há ${h} h`; const d = Math.floor(h / 24); return d === 1 ? 'há 1 dia' : `há ${d} dias`; };

/** Quem está esperando alguma coisa de mim. A cidade escolhe quantos cabem na rua. */
export function pendenciasDosLeads(leads: LeadDaSede[], normalizar: Normalizar, agora: number): PendenciaDoCrm[] {
  return leads.filter((l) => aberto(l, normalizar)).flatMap((l): PendenciaDoCrm[] => {
    const etapa = normalizar(l.etapa);
    const base = { id: l.id, nome: curto(l.nome), rota: `/dashboard/crm/${l.id}/` };
    const t = tarefas(l)[0];
    if (t) {
      const agoraMesmo = t.encontro && t.ms <= agora && !venceu(t, agora);
      return [{ ...base, venceMs: t.ms, visita: t.encontro, ...(agoraMesmo ? { perfil: 'visita' as const, nota: 'É agora' } : {}) }];
    }
    if (etapa === 'Negociação') return [{ ...base, emNegociacao: true }];
    const c = l.circuito || {}; const criado = emMs(l.createdAt);
    const ninguemFalou = !c.tentativas && !c.contatosFeitos && !c.primeiroContatoEm;
    if (etapa === 'Entrada' && ninguemFalou && criado && agora - criado < NOVO_ATE) return [{ ...base, perfil: 'novo', nota: `Chegou ${faz(agora - criado)}` }];
    // os "leads esquecidos" do Plano de ação do CRM: aberto e sem próximo passo marcado. Vão pro fim da fila.
    return [{ ...base, perfil: 'sumido', nota: 'Sem próximo passo' }];
  });
}

/** Os imóveis que eu anotei em Captações viram proprietário na rua: no máximo dois, trocando todo dia */
export function donosPraCaptar(marcas: { notas?: unknown; excluidos?: unknown } | null | undefined, agora: number, max = 2): PendenciaDoCrm[] {
  const notas = (marcas?.notas && typeof marcas.notas === 'object' ? marcas.notas : {}) as Record<string, unknown>;
  const fora = (marcas?.excluidos && typeof marcas.excluidos === 'object' ? marcas.excluidos : {}) as Record<string, unknown>;
  const ids = Object.keys(notas).filter((k) => typeof notas[k] === 'string' && (notas[k] as string).trim() && !fora[k]).sort();
  const de = Math.round(inicioMs(ymd(new Date(agora))) / 86_400_000);
  return Array.from({ length: Math.min(max, ids.length) }, (_, i) => ids[(de + i) % ids.length])
    .map((k) => ({ id: `dono-${k}`, nome: 'Proprietário', nota: curto(notas[k] as string, 60), rota: '/dashboard/captacoes/', perfil: 'dono' as const }));
}

/** O que a Janete olha. Conta CLIENTE atrasado, não tarefa atrasada. */
export function diaDaJanete(leads: LeadDaSede[], normalizar: Normalizar, agora: number, marquei: number, leadEsperando = false): Dia {
  const vivos = leads.filter((l) => aberto(l, normalizar)); const d = new Date(agora);
  const fim = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  const hoje = vivos.flatMap((l) => tarefas(l).filter((t) => t.encontro && t.ms >= agora && t.ms < fim).map((t) => ({ ms: t.ms, nome: curto(l.nome).split(' ')[0] })))
    .sort((a, b) => a.ms - b.ms).map(({ ms, nome }) => { const h = new Date(ms); return { nome, hora: `${h.getHours()}h${h.getMinutes() ? String(h.getMinutes()).padStart(2, '0') : ''}` }; });
  return {
    leadEsperando, marquei, hoje,
    atrasadas: vivos.filter((l) => tarefas(l).some((t) => venceu(t, agora))).length,
    propostas: vivos.filter((l) => normalizar(l.etapa) === 'Negociação' && !tarefas(l).length).length,
    // os esquecidos do CRM (sem tarefa), fora a proposta parada, que já conta ali em cima
    esquecidos: vivos.filter((l) => normalizar(l.etapa) !== 'Negociação' && !tarefas(l).length).length,
  };
}

// ── O que eu já fiz hoje ────────────────────────────────────────────────────
/** Uma linha do histórico do cliente, contada pela mesma regra do placar (lib/jogoDados.ts) */
export type Evento = { tipo: 'contato' | 'marcou' | 'fez'; ms: number };
const CONTATOS = ['Follow-up', 'Ligação', 'WhatsApp', 'Contato'];
export function eventosDaInteracao(i: { type?: unknown; notes?: unknown; por?: unknown; taskId?: unknown; timestamp?: unknown }, meuNome: string, ehMarcacao: (tipo: string, notas: string) => boolean, tipoDaTarefa: (id: string) => string | undefined): Evento[] {
  const ms = emMs(i.timestamp); const tipo = String(i.type || ''); const notas = String(i.notes || ''); if (!ms) return [];
  const e: Evento[] = [];
  if (/^✅ (Meet realizado|Visita realizada)/.test(notas)) e.push({ tipo: 'fez', ms });
  else if (ehMarcacao(tipo, notas) || (tipo === 'Tarefa Agendada' && ['Meet', 'Visita'].includes(tipoDaTarefa(String(i.taskId || '')) || ''))) e.push({ tipo: 'marcou', ms });
  const por = String(i.por || '').trim();
  if (CONTATOS.includes(tipo) && !notas.startsWith('☎️') && (!por || por === meuNome.trim())) e.push({ tipo: 'contato', ms });
  return e;
}

/**
 * Quantos contatos valem hoje e quanta energia sobra. Vale o ritmo de gente
 * (bolso.ts), e lead que eu peguei e ainda não falei prende energia.
 */
export function folegoDeHoje(f: Feitos, leadsSemContato: number, extras: number, agora: number): { contatos: number; energia: number } {
  const de = inicioMs(ymd(new Date(agora))); const contatos = contatosQueValem(f.contatos.filter((c) => c.ms >= de && c.ms <= agora)).length;
  return { contatos, energia: energiaCom(contatos, f.leadsAceitos.filter((l) => l.aceitoMs >= de).length, leadsSemContato, extras) };
}

/**
 * O placar da casa é recalculado de hora em hora. Isto é o que EU fiz hoje
 * depois do último cálculo, com as mesmas travas (1 contato por cliente, 20 por dia).
 */
export function depoisDoCalculo(f: Feitos, calculadoMs: number, agora: number): Contagem {
  const dia = ymd(new Date(agora)); const janela: Janela = { inicio: dia, fim: dia }; const ate = (ms: number) => ms <= calculadoMs;
  const tudo = contar(f, janela, agora);
  const antes = contar({ contatos: f.contatos.filter((c) => ate(c.ms)), leadsAceitos: f.leadsAceitos.filter((l) => ate(l.aceitoMs)), tarefas: [], marcouMs: f.marcouMs.filter(ate), fezMs: f.fezMs.filter(ate), propostas: f.propostas.filter((p) => ate(p.ms)), vendas: f.vendas }, janela, agora);
  const falta = somar([]); JOGADAS.forEach((j) => { falta[j.id] = Math.max(0, tudo[j.id] - antes[j.id]); }); return falta;
}

// ── A turma: quem está online e quem está de fora ───────────────────────────
/** Sem sinal por este tempo, a pessoa sai da cidade */
export const SUMIU_MS = 300_000;
export const MAX_RECADO = 36;
/** O recado de quem saiu vale só no dia em que foi escrito: "No dentista" de ontem confunde */
export const RECADO_DIAS = 1;
/** Vendeu há até três dias e está de fora: é folga merecida */
export const FOLGA_DIAS = 3;
export interface SinalDePresenca { id: string; nome?: unknown; sala?: unknown; x?: unknown; z?: unknown; ocupado?: unknown; recado?: unknown; visual?: unknown; nivel?: unknown; em: number }
/** O pedaço do cadastro (usuarios/{uid}) que é da Sede. Cada um escreve o seu; o jeito, o administrador também. */
export interface PerfilDaSede { nome?: unknown; tipoConta?: unknown; sedeVisual?: unknown; sedeEstilo?: unknown; sedeRecado?: unknown; sedeRecadoDia?: unknown; sedeInvisivel?: unknown }
export type ColegaDaSede = Colega & { fora?: boolean; folga?: boolean; estilo?: Estilo };

const salaValida = (s: unknown): SalaId => (SALAS.some((q) => q.id === s) ? (s as SalaId) : 'recepcao');
export const estiloValido = (e: unknown): Estilo | undefined => ESTILOS.find((x) => x.id === e)?.id;
const diasEntre = (de: string, ate: string) => Math.round((inicioMs(ate) - inicioMs(de)) / 86_400_000);
const ehDia = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
export const recadoDeHoje = (p: PerfilDaSede | undefined, hoje: string): string => (ehDia(p?.sedeRecadoDia) && diasEntre(p!.sedeRecadoDia as string, hoje) < RECADO_DIAS ? limparTexto(p!.sedeRecado, MAX_RECADO) : '');
export const vendeuHaPouco = (dia: string | undefined, hoje: string): boolean => { if (!ehDia(dia)) return false; const d = diasEntre(dia, hoje); return d >= 0 && d <= FOLGA_DIAS; };

/** Primeiro nome; com dois iguais na casa, entra a letra do sobrenome */
export function comoChamar(id: string, nomes: Record<string, string>): string {
  const partes = (n: string | undefined) => limparTexto(n, 60).split(' ').filter(Boolean); const [primeiro, ...resto] = partes(nomes[id]); if (!primeiro) return 'Colega';
  const repetido = Object.keys(nomes).some((k) => k !== id && chave(partes(nomes[k])[0] || '') === chave(primeiro)); const fim = resto[resto.length - 1];
  return (repetido && fim ? `${primeiro} ${fim[0].toUpperCase()}.` : primeiro).slice(0, 24);
}

/** Quem deu sinal há pouco. `agoraNoServidor`: o relógio do notebook pode estar errado. */
export function quemTaOnline(sinais: SinalDePresenca[], eu: string, agoraNoServidor: number): ColegaDaSede[] {
  return sinais.filter((s) => s.id !== eu && agoraNoServidor - s.em < SUMIU_MS).map((s): ColegaDaSede => {
    const x = Number(s.x); const z = Number(s.z); const noMapa = s.x !== undefined && s.z !== undefined && x >= MUNDO.x0 && x <= MUNDO.x1 && z >= MUNDO.z0 && z <= MUNDO.z1;
    const nivel = Math.max(1, Math.min(10, Math.floor(Number(s.nivel)) || 1)); const recado = limparTexto(s.recado, MAX_RECADO);
    return { id: s.id, nome: limparTexto(s.nome, 24) || 'Colega', sala: salaValida(s.sala), nivel, visual: visualValido(s.visual), ocupado: s.ocupado === true, ...(noMapa ? { x, z } : {}), ...(recado ? { recado } : {}) };
  });
}
/**
 * A casa inteira: os online onde estão, os outros dormindo na rede da praia.
 * Nunca diz quando a pessoa esteve aqui, e quem marcou invisível não aparece.
 */
export function aTurma(o: { sinais: SinalDePresenca[]; pessoas: Record<string, PerfilDaSede>; eu: string; agoraNoServidor: number; hoje: string; pontosTemporada: Record<string, number>; ultimaVenda: Record<string, string> }): ColegaDaSede[] {
  const visiveis = Object.keys(o.pessoas).filter((id) => id !== o.eu && o.pessoas[id].sedeInvisivel !== true); const nomes = Object.fromEntries(Object.entries(o.pessoas).map(([id, p]) => [id, String(p.nome || '')]));
  const extra = (id: string) => { const estilo = estiloValido(o.pessoas[id]?.sedeEstilo); return estilo ? { estilo } : {}; }; const ordem = (a: ColegaDaSede, b: ColegaDaSede) => a.nome.localeCompare(b.nome, 'pt-BR') || a.id.localeCompare(b.id);
  const online = quemTaOnline(o.sinais, o.eu, o.agoraNoServidor).filter((c) => visiveis.includes(c.id)).map((c) => ({ ...c, nome: comoChamar(c.id, nomes), ...extra(c.id) })).sort(ordem); const aqui = new Set(online.map((c) => c.id));
  const fora = visiveis.filter((id) => !aqui.has(id) && o.pessoas[id].tipoConta !== 'imobiliaria').map((id): ColegaDaSede => {
    const p = o.pessoas[id]; const recado = recadoDeHoje(p, o.hoje);
    return { id, nome: comoChamar(id, nomes), sala: 'quiosque', nivel: nivelDe(o.pontosTemporada[id] || 0).n, visual: visualValido(p.sedeVisual), fora: true, ...(recado ? { recado } : {}), ...(vendeuHaPouco(o.ultimaVenda[id], o.hoje) ? { folga: true } : {}), ...extra(id) };
  }).sort(ordem);
  return [...online, ...fora];
}

// ── Quem pode o quê ─────────────────────────────────────────────────────────
export interface QuemSou { tipoConta?: string; permissoes?: { admin?: boolean; developer?: boolean; locacao?: boolean; ayra?: boolean; sede?: boolean } | null }
/** A mesma régua do menu do CRM (dashboard/layout.tsx) */
export function permissoesDe(u: QuemSou | null | undefined): Record<Permissao, boolean> {
  const dono = u?.tipoConta === 'imobiliaria'; const p = u?.permissoes || {};
  return { admin: dono || !!p.admin, dev: dono || !!p.developer, locacao: dono || !!p.locacao, ayra: dono || !!p.developer || !!p.ayra };
}
export const salasQuePode = (u: QuemSou | null | undefined): SalaId[] => { const p = permissoesDe(u); return SALAS.filter((s) => !s.so || p[s.so]).map((s) => s.id); };
/** Quem vê a Sede: quem tem a tag "Sede" na área do desenvolvedor. Ligada pra equipe nos Ajustes da Sede, todo mundo vê. */
export const podeAbrirSede = (ligada: unknown, u: QuemSou | null | undefined): boolean => ligada === true || !!u?.permissoes?.sede;

// ── Conversa ────────────────────────────────────────────────────────────────
export const MAX_TEXTO = 240;
/** Uma linha só, sem caractere invisível, no tamanho que a regra do banco aceita */
export const limparTexto = (t: unknown, max = MAX_TEXTO): string => String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).replace(/[\ud800-\udbff]$/, '');
export const canalAberto = (c: string): boolean => c === 'geral' || (c.startsWith('sala:') && SALAS.some((s) => s.id === c.slice(5)));
/** "dm:a_b" → com quem eu estou falando (null = não é conversa minha) */
export function outroDoDm(canal: string, eu: string): string | null {
  if (!canal.startsWith('dm:')) return null; const par = canal.slice(3);
  const outro = par.startsWith(`${eu}_`) ? par.slice(eu.length + 1) : par.endsWith(`_${eu}`) ? par.slice(0, -(eu.length + 1)) : '';
  return outro && outro !== eu ? outro : null;
}

// ── A região ────────────────────────────────────────────────────────────────
const numero = (n: unknown): number | undefined => (typeof n === 'number' && Number.isFinite(n) ? n : undefined);
/** O que vem de sedeConfig pode estar pela metade. Sem cidade e sem prédio, usa a região de exemplo. */
export function regiaoValida(x: unknown): Regiao | undefined {
  const r = x as Partial<Regiao> | null | undefined; const cidade = limparTexto(r?.cidade, 24); if (!r || !cidade) return undefined;
  const predios = (Array.isArray(r.predios) ? r.predios : []).slice(0, 6).flatMap((p) => {
    const nome = limparTexto(p?.nome, 24); if (!nome) return []; const total = Math.max(1, Math.floor(Number(p.total)) || 1); const lat = numero(p.lat); const lng = numero(p.lng);
    return [{ nome, total, vendidas: Math.max(0, Math.min(total, Math.floor(Number(p.vendidas)) || 0)), ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}) }];
  });
  const lat = numero(r.sede?.lat); const lng = numero(r.sede?.lng);
  return { cidade, placas: (Array.isArray(r.placas) ? r.placas : []).map((p) => limparTexto(p, 24)).filter(Boolean).slice(0, 3), predios, ...(lat !== undefined && lng !== undefined ? { sede: { lat, lng } } : {}) };
}
/** Quantas vendas assinadas cada prédio tem, pelo nome do empreendimento */
export function vendidasPorPredio(predios: { nome: string }[], vendas: { status?: unknown; empreendimento?: unknown }[]): Record<string, number> {
  const n: Record<string, number> = {};
  for (const p of predios) n[p.nome] = vendas.filter((v) => v.status === 'assinada' && chave(String(v.empreendimento || '')) === chave(p.nome)).length;
  return n;
}
