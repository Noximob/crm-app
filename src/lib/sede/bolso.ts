/**
 * O BOLSO — o que é só do jogo: moedas, carteira de clientes, missões do dia, sequência, energia e lojinha.
 *
 * REGRA DE OURO: moeda NÃO é ponto. Ponto vem do CRM (lib/jogo.ts) e decide
 * ranking e prêmio. Moeda compra enfeite ou vira LEAD EXTRA, que só abre depois de
 * 10 contatos no dia. O lead normal do rodízio sai da energia, que vem de ligar.
 *
 * MOEDA SÓ SAI DE AÇÃO NO CRM (contato, visita marcada, cliente resolvido, lead pego,
 * missão de contato). Andar, passear, ficar num lugar ou ficar online não pagam nada.
 * Cada moeda entra com a fonte dela (`ganhar`): o extrato do dia (`ganhos`) e o total
 * (`total`) dizem de onde veio cada uma. A tabela MOEDAS é a mesma que aparece no jogo.
 *
 * PRA MUDAR O RITMO DO JOGO: mexe só no bloco "OS NÚMEROS" e nas tabelas de missão
 * e de loja logo abaixo. Depois roda `node src/lib/__tests__/equilibrio.test.mjs --tabela`:
 * ele simula uma semana com jeitos diferentes de trabalhar e reclama se o jogo
 * passou a pagar mais pra quem passeia do que pra quem liga.
 * Regra pura: `node src/lib/__tests__/rua.test.mjs`.
 */
import type { Perfil } from './rua';

// ══ OS NÚMEROS ══════════════════════════════════════════════════════════════
/** Contato: 2 moedas cada, até 30 por dia. (O ponto é outra conta: 1 por contato, até 20, em lib/jogo.ts.) */
export const MOEDA_CONTATO = 2; export const CONTATOS_QUE_PAGAM = 30;
/** Faixas da Sala de ligação: bateu no dia, ganha. Cada faixa paga melhor que a anterior. */
export const FAIXAS_LIGACAO = [{ n: 10, moedas: 15 }, { n: 20, moedas: 35 }, { n: 30, moedas: 60 }];
/** Visita marcada: além dos pontos, uma lenha na costela e isto no bolso */
export const MOEDA_LENHA = 50;
/** Quantos clientes da rua pagam moeda por dia (o resto entra na carteira do mesmo jeito) */
export const CLIENTES_QUE_PAGAM = 12;
/** Lead novo pego no atendimento (o do rodízio, que a energia libera): paga na hora */
export const MOEDA_LEAD = 5; export const LEADS_QUE_PAGAM = 6;
/** As três missões do dia */
export const PREMIO_BAU = 40;
/** Energia: cada contato enche 1, cada lead novo gasta 2. O dia começa com o bastante pra um lead. */
export const ENERGIA_MAX = 6; export const ENERGIA_INICIO = 2; export const ENERGIA_LEAD = 2;
/** Lead extra: custa moeda (preço na LOJA), só abre com 10 contatos no dia e no máximo 2 por dia. Sorte na roleta, sozinha, não compra lead. */
export const LEAD_EXTRA = { minContatos: 10, porDia: 2 };
/** A lambida da Nega: uma sorte que acontece no meio do dia, só pra quem já fez `depoisDe` contatos. Pouca moeda e poucas vezes.
 *  (Número de teste: o Beto e o Renan calibram depois. Moeda continua sem virar ponto.) */
export const SORTE_NEGA = { moedas: 5, porDia: 2, depoisDe: 3 };
/** De onde vem moeda. É o extrato (ganhos/total) e a tabela que o jogo mostra em "Moedas". */
export type Fonte = 'contato' | 'faixa' | 'lenha' | 'cliente' | 'lead' | 'missao' | 'bau' | 'nega';
/** A tabela das moedas: o que fazer no CRM, quanto paga e a trava de cada uma */
export const MOEDAS: { fonte: Fonte; acao: string; paga: string; trava: string }[] = [
  { fonte: 'contato', acao: 'Contato registrado no CRM', paga: `${MOEDA_CONTATO} cada`, trava: `até ${CONTATOS_QUE_PAGAM} por dia, um por cliente` },
  { fonte: 'faixa', acao: 'Bater 10, 20 e 30 contatos no dia', paga: FAIXAS_LIGACAO.map((f) => f.moedas).join(', '), trava: 'uma vez cada faixa' },
  { fonte: 'lenha', acao: 'Visita ou reunião marcada', paga: String(MOEDA_LENHA), trava: 'remarcação não conta' },
  { fonte: 'cliente', acao: 'Cliente da praça resolvido no CRM', paga: '6 a 50 (VIP vale o triplo)', trava: `até ${CLIENTES_QUE_PAGAM} por dia` },
  { fonte: 'lead', acao: 'Lead novo pego no atendimento', paga: String(MOEDA_LEAD), trava: `até ${LEADS_QUE_PAGAM} por dia` },
  { fonte: 'missao', acao: 'Missão do dia (as três são de contato)', paga: '25 a 50', trava: 'uma vez cada' },
  { fonte: 'bau', acao: 'As três missões feitas', paga: String(PREMIO_BAU), trava: 'uma vez por dia' },
  { fonte: 'nega', acao: 'Sorte da Nega', paga: String(SORTE_NEGA.moedas), trava: `depois de ${SORTE_NEGA.depoisDe} contatos, até ${SORTE_NEGA.porDia} por dia` },
];
/** Trava contra registro falso: de cada 10 minutos valem no máximo 8 contatos, e do mesmo cliente vale um por dia.
 *  Fica abaixo de LEAD_EXTRA.minContatos de propósito: despejar registro de uma vez não abre lead extra nem a primeira faixa. */
export const RITMO = { contatos: 8, minutos: 10 };

// ══ MISSÕES DO DIA ══════════════════════════════════════════════════════════
/** O que a pessoa fez, contado no dia. Só contato, cliente, lenha e lead mexem em moeda; o resto é só conta. */
export type Feito = 'cliente' | 'papo' | 'chat' | 'sala' | 'carinho' | 'contato' | 'encontro' | 'lenha' | 'lead';
export interface MissaoDia { id: string; texto: string; feito: Feito; alvo: number; premio: number }
/** As três de cada dia são de contato, em degraus: dá pra fazer até com a carteira em dia, pela Ligação Ativa.
 *  A terceira muda com o jeito de cada um. Nenhuma depende de ter cliente atrasado ou de marcar visita. */
const POOL: MissaoDia[] = [
  { id: 'contato5', texto: 'Faz 5 contatos', feito: 'contato', alvo: 5, premio: 25 },
  { id: 'contato10', texto: 'Chega a 10 contatos', feito: 'contato', alvo: 10, premio: 35 },
];
/** O que move cada um. A pessoa escolhe; ninguém precisa mostrar resultado de teste. */
export type Estilo = 'competir' | 'aparecer' | 'ajudar' | 'acertar';
export const ESTILOS: { id: Estilo; nome: string; texto: string }[] = [
  { id: 'competir', nome: 'Competir', texto: 'Quero passar os outros' }, { id: 'aparecer', nome: 'Aparecer', texto: 'Gosto de gente e de palco' },
  { id: 'ajudar', nome: 'Ajudar', texto: 'Jogo pelo time' }, { id: 'acertar', nome: 'Acertar', texto: 'Quero tudo em ordem' },
];
const DO_ESTILO: Record<Estilo, MissaoDia> = {
  competir: { id: 'e-contato15', texto: 'Chega a 15 contatos e passa a turma', feito: 'contato', alvo: 15, premio: 50 },
  aparecer: { id: 'e-contato12', texto: 'Chega a 12 contatos: quem liga aparece', feito: 'contato', alvo: 12, premio: 45 },
  ajudar: { id: 'e-costela12', texto: 'Faz 12 contatos pela costela da casa', feito: 'contato', alvo: 12, premio: 45 },
  acertar: { id: 'e-registra12', texto: 'Registra 12 contatos, um por cliente', feito: 'contato', alvo: 12, premio: 45 },
};

// ══ LOJA ════════════════════════════════════════════════════════════════════
export interface Produto { id: string; nome: string; preco: number; tipo: 'roupa' | 'cabeca' | 'rastro' | 'patinete' | 'pet' | 'lead'; valor: string; texto: string }
/** O primeiro enfeite sai no primeiro dia de trabalho; a coroa leva semanas. O lead extra é de gastar: compra de novo, por `comprarLead`. */
export const LOJA: Produto[] = [
  { id: 'leadextra', nome: 'Lead extra', preco: 60, tipo: 'lead', valor: 'lead', texto: 'Depois de 10 contatos no dia. Até 2 por dia' },
  { id: 'palha', nome: 'Chapéu de palha', preco: 40, tipo: 'cabeca', valor: 'palha', texto: 'Pra quem capta na praia' },
  // roupas: a cor que a pessoa escolheu na entrada vira a cor da peça (no terno, vira a gravata)
  { id: 'roupa-polo', nome: 'Camisa polo', preco: 50, tipo: 'roupa', valor: 'polo', texto: 'Gola e botão, na cor da tua camisa' },
  { id: 'roupa-florida', nome: 'Camisa florida', preco: 80, tipo: 'roupa', valor: 'florida', texto: 'Clima de Penha o ano inteiro' },
  { id: 'roupa-moletom', nome: 'Moletom', preco: 110, tipo: 'roupa', valor: 'moletom', texto: 'Com capuz e bolso' },
  { id: 'roupa-vestido', nome: 'Vestido', preco: 110, tipo: 'roupa', valor: 'vestido', texto: 'Na cor da tua camisa' },
  { id: 'roupa-social', nome: 'Social com gravata', preco: 160, tipo: 'roupa', valor: 'social', texto: 'Pra dia de assinatura' },
  { id: 'roupa-terno', nome: 'Terno', preco: 340, tipo: 'roupa', valor: 'terno', texto: 'Terno escuro, gravata na tua cor' },
  // as skins: a da casa, a do futebol, a da praia e as de quem já vendeu muito
  { id: 'roupa-nox', nome: 'Camisa da Nox', preco: 120, tipo: 'roupa', valor: 'nox', texto: 'Preta, com a gola e a marca em rosa' },
  { id: 'roupa-time', nome: 'Camisa do time', preco: 90, tipo: 'roupa', valor: 'time', texto: 'Listrada na tua cor, número 10 nas costas' },
  { id: 'roupa-regata', nome: 'Regata de praia', preco: 70, tipo: 'roupa', valor: 'regata', texto: 'Braço de fora pra captar na orla' },
  { id: 'roupa-jaqueta', nome: 'Jaqueta de couro', preco: 220, tipo: 'roupa', valor: 'jaqueta', texto: 'Marrom, com zíper e gola' },
  { id: 'roupa-capa', nome: 'Capa de herói', preco: 380, tipo: 'roupa', valor: 'capa', texto: 'Capa vermelha por cima da tua camisa' },
  { id: 'roupa-smoking', nome: 'Smoking', preco: 520, tipo: 'roupa', valor: 'smoking', texto: 'Preto, gravata-borboleta: noite de premiação' },
  { id: 'antena', nome: 'Antena de mola', preco: 60, tipo: 'cabeca', valor: 'antena', texto: 'Balança quando tu corre' },
  { id: 'pat-azul', nome: 'Patinete azul', preco: 90, tipo: 'patinete', valor: '#4fb4ff', texto: 'Mesma velocidade, mais estilo' },
  { id: 'caramelo', nome: 'Petisco da Nega', preco: 130, tipo: 'pet', valor: 'sim', texto: 'Ela passa a andar contigo' },
  { id: 'rastro-coracao', nome: 'Rastro de coração', preco: 180, tipo: 'rastro', valor: '#ff5c8a', texto: 'Sai do patinete quando corre' },
  { id: 'cartola', nome: 'Cartola', preco: 260, tipo: 'cabeca', valor: 'cartola', texto: 'Pra assinar contrato' },
  { id: 'rastro-ouro', nome: 'Rastro de ouro', preco: 440, tipo: 'rastro', valor: '#ffd04a', texto: 'Todo mundo vê tu passar' },
  { id: 'pat-ouro', nome: 'Patinete dourado', preco: 700, tipo: 'patinete', valor: '#ffd04a', texto: 'Brilha de noite' },
  { id: 'coroa', nome: 'Coroa', preco: 1200, tipo: 'cabeca', valor: 'coroa', texto: 'Só pra quem juntou muito' },
];

// ══ A CONTA ═════════════════════════════════════════════════════════════════
export interface Bolso {
  moedas: number;
  /** quantos de cada perfil; a chave com "+" é o VIP */
  carteira: Record<string, number>;
  comprados: string[]; usando: { rastro?: string; patinete?: string; pet?: boolean };
  sequencia: number; ultimoDia: string; estilo: Estilo;
  /** contadores do dia (zeram quando vira o dia). `chao` = moedas do chão que não estão lá: as que não saíram hoje e as já pegas */
  hoje: Partial<Record<Feito | 'leadsExtra' | 'nega', number>>; pagas: string[]; bau: boolean;
  /** de onde veio cada moeda: `ganhos` é o extrato de hoje, `total` desde o começo */
  ganhos: Partial<Record<Fonte, number>>; total: Partial<Record<Fonte, number>>;
}
export const bolsoVazio = (): Bolso => ({ moedas: 0, carteira: {}, comprados: [], usando: {}, sequencia: 0, ultimoDia: '', estilo: 'competir', hoje: {}, pagas: [], bau: false, ganhos: {}, total: {} });

/** Três por dia, todas de contato: 5, 10 e a do jeito da pessoa */
export function missoesDoDia(_dia: string, estilo: Estilo = 'competir'): MissaoDia[] { return [POOL[0], POOL[1], DO_ESTILO[estilo] || DO_ESTILO.competir]; }

/** Põe moeda no bolso dizendo de onde veio. É a única porta de entrada de moeda. */
export function ganhar(b: Bolso, fonte: Fonte, n: number): Bolso {
  if (!(n > 0)) return b; return { ...b, moedas: b.moedas + n, ganhos: { ...b.ganhos, [fonte]: (b.ganhos[fonte] || 0) + n }, total: { ...b.total, [fonte]: (b.total[fonte] || 0) + n } };
}
/** O extrato: quanto entrou de cada fonte (hoje ou no total), na ordem da tabela, sem as zeradas */
export const extrato = (g: Partial<Record<Fonte, number>>) => MOEDAS.filter((m) => (g[m.fonte] || 0) > 0).map((m) => ({ ...m, n: g[m.fonte] || 0 }));

const util = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6; const de = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
/** Vira o dia: zera os contadores e conta a sequência. Fim de semana não quebra. Moeda e item comprado ninguém perde. */
export function abrirDia(b: Bolso, dia: string): Bolso {
  if (b.ultimoDia === dia) return b; let quebrou = !b.ultimoDia;
  if (b.ultimoDia) for (const d = de(b.ultimoDia), fim = de(dia); ;) { d.setDate(d.getDate() + 1); if (d >= fim) break; if (util(d)) { quebrou = true; break; } }
  return { ...b, ultimoDia: dia, sequencia: quebrou ? 1 : b.sequencia + 1, hoje: {}, pagas: [], bau: false, ganhos: {} };
}
export interface Efeito { bolso: Bolso; prontas: MissaoDia[]; bau: boolean }
/** Conta uma coisa feita. Visita marcada paga na hora; missão paga quando fecha, uma vez só; as três abrem o baú. */
export function fazer(b: Bolso, feito: Feito, n = 1): Efeito {
  const hoje = { ...b.hoje, [feito]: (b.hoje[feito] || 0) + n }; const ms = missoesDoDia(b.ultimoDia, b.estilo); const prontas = ms.filter((m) => !b.pagas.includes(m.id) && (hoje[m.feito] || 0) >= m.alvo);
  const pagas = [...b.pagas, ...prontas.map((m) => m.id)]; const bau = !b.bau && ms.every((m) => pagas.includes(m.id));
  let r: Bolso = { ...b, hoje, pagas, bau: b.bau || bau }; if (feito === 'lenha') r = ganhar(r, 'lenha', n * MOEDA_LENHA); r = ganhar(r, 'missao', prontas.reduce((s, m) => s + m.premio, 0)); if (bau) r = ganhar(r, 'bau', PREMIO_BAU);
  return { bolso: r, prontas, bau };
}
/** Fechou com um cliente da rua: entra na carteira e paga (VIP vale o triplo). Chamar ANTES de fazer(b, 'cliente'). */
export function guardarCliente(b: Bolso, e: Perfil, vip: boolean, moedas: number): Bolso { const k = vip ? `${e}+` : e; const paga = (b.hoje.cliente || 0) < CLIENTES_QUE_PAGAM; return ganhar({ ...b, carteira: { ...b.carteira, [k]: (b.carteira[k] || 0) + 1 } }, 'cliente', paga ? moedas * (vip ? 3 : 1) : 0); }
/** Lead pego no atendimento: paga na hora, até LEADS_QUE_PAGAM por dia. Conta 'lead' no dia (chamar no lugar de fazer(b, 'lead')). */
export function pagarLead(b: Bolso): Bolso { const n = b.hoje.lead || 0; const r = { ...b, hoje: { ...b.hoje, lead: n + 1 } }; return n < LEADS_QUE_PAGAM ? ganhar(r, 'lead', MOEDA_LEAD) : r; }
/** Contatos do dia indo de `antes` pra `depois`: o fixo de cada um vai pra 'contato' e as faixas que cruzou pra 'faixa' */
export function pagarContatos(b: Bolso, antes: number, depois: number): Bolso {
  const fixo = Math.max(0, Math.min(depois, CONTATOS_QUE_PAGAM) - Math.min(antes, CONTATOS_QUE_PAGAM)) * MOEDA_CONTATO; const faixa = FAIXAS_LIGACAO.reduce((s, f) => s + (antes < f.n && depois >= f.n ? f.moedas : 0), 0);
  return ganhar(ganhar(b, 'contato', fixo), 'faixa', faixa);
}

// ── Ligação ─────────────────────────────────────────────────────────────────
export const faixaDe = (antes: number, depois: number) => FAIXAS_LIGACAO.find((f) => antes < f.n && depois >= f.n) || null;
export const proximaFaixa = (n: number) => FAIXAS_LIGACAO.find((f) => n < f.n) || null;
/** Quanto entra no bolso quando os contatos do dia vão de `antes` pra `depois`: o fixo de cada um e as faixas que cruzou */
export const moedasDeContato = (antes: number, depois: number) => Math.max(0, Math.min(depois, CONTATOS_QUE_PAGAM) - Math.min(antes, CONTATOS_QUE_PAGAM)) * MOEDA_CONTATO + FAIXAS_LIGACAO.reduce((s, f) => s + (antes < f.n && depois >= f.n ? f.moedas : 0), 0);
/** O que vale no jogo, tirado do que o CRM gravou: um por cliente no dia e no ritmo de gente. Registrar tudo de uma vez conta só os 8 primeiros. */
export function contatosQueValem<T extends { cliente: string; ms: number }>(lista: T[]): T[] {
  const vistos = new Set<string>(); const vale: T[] = [];
  for (const c of [...lista].sort((a, b) => a.ms - b.ms)) {
    const chave = `${new Date(c.ms).toDateString()}|${c.cliente}`; const antigo = vale[vale.length - RITMO.contatos];
    if (vistos.has(chave) || (antigo && c.ms - antigo.ms < RITMO.minutos * 60_000)) continue;
    vistos.add(chave); vale.push(c);
  }
  return vale;
}

// ── Energia: ligação puxa lead ──────────────────────────────────────────────
/** `extras` = leads extras comprados hoje (b.hoje.leadsExtra): cada um devolve a energia de um lead */
export const energiaDe = (contatosHoje: number, leadsHoje: number, extras = 0) => Math.max(0, Math.min(ENERGIA_MAX, ENERGIA_INICIO + contatosHoje + (extras - leadsHoje) * ENERGIA_LEAD));
/** No CRM de verdade: lead que a pessoa pegou e ainda não teve nenhum contato prende a energia. Falou com ele, soltou.
 *  Sem isto, quem não liga pra ninguém levava um lead por dia só por aparecer. */
export const energiaCom = (contatosHoje: number, leadsHoje: number, leadsSemContato: number, extras = 0) => Math.max(0, energiaDe(contatosHoje, leadsHoje, extras) - leadsSemContato * ENERGIA_LEAD);

/** A Nega lambeu: paga a sorte se a pessoa já trabalhou hoje (SORTE_NEGA.depoisDe contatos) e ainda tem sorte sobrando. Senão, null. */
export function sorteDaNega(b: Bolso, contatosHoje: number): Bolso | null { const n = b.hoje.nega || 0; if (n >= SORTE_NEGA.porDia || contatosHoje < SORTE_NEGA.depoisDe) return null; return ganhar({ ...b, hoje: { ...b.hoje, nega: n + 1 } }, 'nega', SORTE_NEGA.moedas); }
export function comprar(b: Bolso, id: string): Bolso | null { const p = LOJA.find((x) => x.id === id); if (!p || p.tipo === 'lead' || b.comprados.includes(id) || b.moedas < p.preco) return null; return { ...b, moedas: b.moedas - p.preco, comprados: [...b.comprados, id] }; }

const falta = (n: number, um: string, varios: string) => (n === 1 ? `Falta 1 ${um}` : `Faltam ${n} ${varios}`);
/** Compra um lead extra, ou diz numa frase por que ainda não dá. Os contatos são os que valem (contatosQueValem), não os digitados.
 *  Passando `leadsHoje`, recusa também quando a pessoa ainda tem energia: ela gastaria moeda à toa. */
export function comprarLead(b: Bolso, contatosHoje: number, leadsHoje?: number): { bolso: Bolso } | { motivo: string } {
  const ja = b.hoje.leadsExtra || 0; const preco = LOJA.find((p) => p.tipo === 'lead')!.preco;
  if (contatosHoje < LEAD_EXTRA.minContatos) return { motivo: `${falta(LEAD_EXTRA.minContatos - contatosHoje, 'contato', 'contatos')} pra abrir o lead extra` };
  if (ja >= LEAD_EXTRA.porDia) return { motivo: `Tu já pegou ${LEAD_EXTRA.porDia} hoje. Amanhã abre de novo` };
  if (leadsHoje !== undefined && energiaDe(contatosHoje, leadsHoje, ja) >= ENERGIA_LEAD) return { motivo: 'Tu ainda tem energia pra pegar lead. Guarda as moedas' };
  if (b.moedas < preco) return { motivo: `${falta(preco - b.moedas, 'moeda', 'moedas')} pro lead extra` };
  return { bolso: { ...b, moedas: b.moedas - preco, hoje: { ...b.hoje, leadsExtra: ja + 1 } } };
}

/** O que vem do banco ou do navegador pode estar velho: completa o que falta e joga fora o que não presta */
const FONTES = new Set<string>(['contato', 'faixa', 'lenha', 'cliente', 'lead', 'missao', 'bau', 'nega']);
const fontes = (x: unknown): Partial<Record<Fonte, number>> => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, n]) => FONTES.has(k) && Number.isFinite(Number(n)) && Number(n) > 0).map(([k, n]) => [k, Math.floor(Number(n))]));
export function bolsoValido(x: unknown): Bolso {
  const v = (x && typeof x === 'object' ? x : {}) as Partial<Bolso>; const b = bolsoVazio(); const num = (n: unknown) => (Number.isFinite(Number(n)) ? Math.max(0, Math.floor(Number(n))) : 0); const txt = (l: unknown) => (Array.isArray(l) ? l.filter((s): s is string => typeof s === 'string') : []);
  return { moedas: num(v.moedas), carteira: Object.fromEntries(Object.entries(v.carteira || {}).map(([k, n]) => [k, num(n)]).filter(([, n]) => n)), comprados: txt(v.comprados).filter((i) => LOJA.some((p) => p.id === i && p.tipo !== 'lead')), usando: v.usando && typeof v.usando === 'object' ? v.usando : {}, sequencia: num(v.sequencia), estilo: ESTILOS.some((e) => e.id === v.estilo) ? (v.estilo as Estilo) : b.estilo, ultimoDia: /^\d{4}-\d{2}-\d{2}$/.test(String(v.ultimoDia)) ? String(v.ultimoDia) : b.ultimoDia, hoje: Object.fromEntries(Object.entries(v.hoje && typeof v.hoje === 'object' ? v.hoje : {}).map(([k, n]) => [k, num(n)]).filter(([, n]) => n)), pagas: txt(v.pagas), bau: !!v.bau, ganhos: fontes(v.ganhos), total: fontes(v.total) };
}
