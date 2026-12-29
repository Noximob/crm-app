/**
 * O JOGO — regras de pontuação da temporada (decididas em 28/12/2026).
 *
 * Módulo puro de propósito (sem Firebase e sem imports): dá pra testar a conta
 * com `node src/lib/__tests__/jogo.test.mjs`. Quem lê o banco é jogoDados.ts.
 *
 * POR QUE ESSES PESOS: seguem o funil da casa. Em média, uma em cada cinco
 * marcações vira venda, então a marcação vale 20 de 100.
 *
 * ANTI-PONTO-FALSO (cada regra existe por um motivo):
 *  - contato: 1 por cliente por dia e no máximo 20 por dia;
 *  - dia sem atraso: só conta dia útil já encerrado E com pelo menos 1 contato
 *    (senão quem tem a carteira vazia ganharia sem fazer nada);
 *  - proposta: 1 por cliente por semana;
 *  - lead rápido: só o que chegou entre 8h e 20h (ninguém é punido por dormir).
 */

export type Jogada = 'contato' | 'leadRapido' | 'diaLimpo' | 'marcou' | 'fez' | 'proposta' | 'venda';
export type Contagem = Record<Jogada, number>;

export const JOGADAS: { id: Jogada; nome: string; plural: string; pontos: number; regra: string }[] = [
  { id: 'contato', nome: 'Contato registrado', plural: 'contatos', pontos: 1, regra: 'Um por cliente no dia, até 20 por dia' },
  { id: 'leadRapido', nome: 'Lead aceito em até 5 min', plural: 'leads rápidos', pontos: 2, regra: 'Lead de anúncio que chegou entre 8h e 20h' },
  { id: 'diaLimpo', nome: 'Dia fechado sem atraso', plural: 'dias limpos', pontos: 5, regra: 'Dia útil, com pelo menos um contato' },
  { id: 'marcou', nome: 'Visita ou reunião marcada', plural: 'marcadas', pontos: 20, regra: 'Remarcação não conta de novo' },
  { id: 'fez', nome: 'Visita ou reunião feita', plural: 'feitas', pontos: 30, regra: 'O colega convidado também ganha' },
  { id: 'proposta', nome: 'Proposta na mesa', plural: 'propostas', pontos: 15, regra: 'Uma por cliente na semana' },
  { id: 'venda', nome: 'Venda assinada', plural: 'vendas', pontos: 100, regra: 'Depois de confirmada no Financeiro' },
];

export const MAX_CONTATOS_DIA = 20;
export const LEAD_RAPIDO_SEG = 5 * 60;
export const HORA_LEAD_INI = 8;
export const HORA_LEAD_FIM = 20;

/** Meta da casa: marcações por semana. */
export const META_MARCACOES_SEMANA = 10;
export const META_VENDAS_CORRETOR = 3;
/** Primeira temporada valendo. Antes disso a tela mostra "aquecimento". */
export const JOGO_INICIO = '2027-01-06';

export const contagemVazia = (): Contagem =>
  ({ contato: 0, leadRapido: 0, diaLimpo: 0, marcou: 0, fez: 0, proposta: 0, venda: 0 });

export const pontosDe = (c: Partial<Contagem> | undefined): number =>
  JOGADAS.reduce((s, j) => s + (Number(c?.[j.id]) || 0) * j.pontos, 0);

export function somar(lista: (Partial<Contagem> | undefined)[]): Contagem {
  const total = contagemVazia();
  for (const c of lista) for (const j of JOGADAS) total[j.id] += Number(c?.[j.id]) || 0;
  return total;
}

// ── Nível ───────────────────────────────────────────────────────────────────
/** Pontos da temporada que abrem cada nível. Zera junto com a temporada. */
export const NIVEIS = [0, 60, 150, 280, 450, 660, 910, 1200, 1530, 1900];
const TITULOS = ['Chegando', 'Chegando', 'Pegando ritmo', 'Pegando ritmo', 'Embalado', 'Embalado', 'Fera', 'Fera', 'Lenda da casa', 'Lenda da casa'];
export interface Nivel { n: number; titulo: string; /** 0 a 1 até o próximo */ parte: number; /** pontos que faltam; 0 no último */ falta: number }
export function nivelDe(pontos: number): Nivel {
  const p = Math.max(0, pontos);
  let i = NIVEIS.length - 1;
  while (i > 0 && p < NIVEIS[i]) i--;
  const prox = NIVEIS[i + 1];
  return { n: i + 1, titulo: TITULOS[i], parte: prox ? (p - NIVEIS[i]) / (prox - NIVEIS[i]) : 1, falta: prox ? prox - p : 0 };
}

// ── Datas (sempre no fuso de quem está usando) ──────────────────────────────
export const ymd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inicioDoDia = (s: string): Date => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
export const inicioMs = (s: string): number => inicioDoDia(s).getTime();
export const fimMs = (s: string): number => { const d = inicioDoDia(s); d.setDate(d.getDate() + 1); return d.getTime() - 1; };
const maisDias = (s: string, n: number): string => { const d = inicioDoDia(s); d.setDate(d.getDate() + n); return ymd(d); };

export interface Janela { inicio: string; fim: string }

/** Semanas seg→dom da temporada; a primeira e a última são cortadas na borda. */
export function semanasDaTemporada(t: Janela): Janela[] {
  const out: Janela[] = [];
  let ini = t.inicio;
  while (ini <= t.fim && out.length < 60) {
    const diaSemana = (inicioDoDia(ini).getDay() + 6) % 7; // seg = 0
    const domingo = maisDias(ini, 6 - diaSemana);
    const fim = domingo < t.fim ? domingo : t.fim;
    out.push({ inicio: ini, fim });
    ini = maisDias(fim, 1);
  }
  return out;
}

export const semanaDe = (dia: string, t: Janela): Janela | null =>
  semanasDaTemporada(t).find((s) => s.inicio <= dia && dia <= s.fim) || null;

export interface Missao { n: 1 | 2 | 3 | 4; titulo: string; texto: string; jogada: Jogada }
const MISSOES: Missao[] = [
  { n: 1, titulo: 'Zerar atraso', texto: 'Feche os dias sem tarefa vencida e deixe a carteira pronta.', jogada: 'diaLimpo' },
  { n: 2, titulo: 'Marcar', texto: 'Encha a agenda: visita ou reunião marcada é o que puxa venda.', jogada: 'marcou' },
  { n: 3, titulo: 'Levar o cliente', texto: 'Tire a visita do papel e chame um colega pra ajudar.', jogada: 'fez' },
  { n: 4, titulo: 'Fechar', texto: 'War Room: proposta na mesa e assinatura.', jogada: 'proposta' },
];
/** A missão segue a semana do mês, contada pela segunda-feira. A 5ª repete a 4ª. */
export function missaoDe(dia: string): Missao {
  const d = inicioDoDia(dia);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return MISSOES[Math.min(4, Math.ceil(d.getDate() / 7)) - 1];
}

// ── A conta ─────────────────────────────────────────────────────────────────
/** Tudo que UM corretor fez, já normalizado (a ordem não importa). */
export interface Feitos {
  /** cliente = id do lead ou do contato da lista fria */
  contatos: { cliente: string; ms: number }[];
  leadsAceitos: { chegouMs: number; aceitoMs: number; tempoSeg: number }[];
  /** fechadaMs null = ainda pendente */
  tarefas: { venceMs: number; fechadaMs: number | null }[];
  marcouMs: number[];
  fezMs: number[];
  propostas: { cliente: string; ms: number }[];
  /** 'YYYY-MM-DD' das vendas assinadas */
  vendas: string[];
}
export const feitosVazios = (): Feitos =>
  ({ contatos: [], leadsAceitos: [], tarefas: [], marcouMs: [], fezMs: [], propostas: [], vendas: [] });

export function contar(f: Feitos, janela: Janela, agoraMs: number): Contagem {
  const ini = inicioMs(janela.inicio);
  const fim = fimMs(janela.fim);
  const dentro = (ms: number) => ms >= ini && ms <= fim;
  const c = contagemVazia();

  const clientesPorDia = new Map<string, Set<string>>();
  for (const x of f.contatos) {
    if (!dentro(x.ms)) continue;
    const dia = ymd(new Date(x.ms));
    if (!clientesPorDia.has(dia)) clientesPorDia.set(dia, new Set());
    clientesPorDia.get(dia)!.add(x.cliente);
  }
  clientesPorDia.forEach((s) => { c.contato += Math.min(MAX_CONTATOS_DIA, s.size); });

  c.leadRapido = f.leadsAceitos.filter((l) => {
    const h = new Date(l.chegouMs).getHours();
    return dentro(l.aceitoMs) && l.tempoSeg <= LEAD_RAPIDO_SEG && h >= HORA_LEAD_INI && h < HORA_LEAD_FIM;
  }).length;

  for (let dia = janela.inicio; dia <= janela.fim; dia = maisDias(dia, 1)) {
    const fimDia = fimMs(dia);
    if (fimDia >= agoraMs) break; // só dia encerrado
    const ds = inicioDoDia(dia).getDay();
    if (ds === 0 || ds === 6 || !clientesPorDia.has(dia)) continue;
    const sobrou = f.tarefas.some((t) => t.venceMs <= fimDia && (t.fechadaMs === null || t.fechadaMs > fimDia));
    if (!sobrou) c.diaLimpo++;
  }

  c.marcou = f.marcouMs.filter(dentro).length;
  c.fez = f.fezMs.filter(dentro).length;
  c.proposta = new Set(f.propostas.filter((p) => dentro(p.ms)).map((p) => p.cliente)).size;
  c.venda = f.vendas.filter((v) => v >= janela.inicio && v <= janela.fim).length;
  return c;
}

export interface LinhaRanking { uid: string; pontos: number; posicao: number; contagem: Contagem }
/** Ordena por pontos; empate divide a posição. */
export function ranking(porCorretor: Record<string, Contagem>, uids: string[]): LinhaRanking[] {
  const linhas = uids
    .map((uid) => ({ uid, contagem: porCorretor[uid] || contagemVazia(), pontos: pontosDe(porCorretor[uid]), posicao: 0 }))
    .sort((a, b) => b.pontos - a.pontos || b.contagem.marcou - a.contagem.marcou);
  linhas.forEach((l, i) => { l.posicao = i > 0 && linhas[i - 1].pontos === l.pontos ? linhas[i - 1].posicao : i + 1; });
  return linhas;
}
