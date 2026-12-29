/**
 * O BOLSO — o que é só do jogo: moedas, carteira de clientes, missões do dia, sequência, energia, roleta e lojinha.
 *
 * REGRA DE OURO: moeda NÃO é ponto. Ponto vem do CRM (lib/jogo.ts) e decide
 * ranking e prêmio. Moeda compra enfeite, vai pra roleta ou vira LEAD EXTRA, que só
 * abre depois de 10 contatos no dia. O lead normal do rodízio sai da energia, que
 * vem de ligar: quem zera as moedas na roleta continua recebendo lead igual.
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
export const MOEDA_LENHA = 30;
/** Quantos clientes da rua pagam moeda por dia (o resto entra na carteira do mesmo jeito) */
export const CLIENTES_QUE_PAGAM = 12;
/** Tempo de foco: sem teto, dava pra juntar moeda com o relógio rodando sozinho */
export const MOEDA_FOCO = 10; export const FOCOS_QUE_PAGAM = 2;
/** A cidade tem 79 moedas no chão, mas por dia só aparecem 4 trilhas de 6, cada dia num lugar */
export const CHAO = { total: 79, trilhas: 4, porTrilha: 6 };
/** As três missões do dia */
export const PREMIO_BAU = 40;
/** Energia: cada contato enche 1, cada lead novo gasta 2. O dia começa com o bastante pra um lead. */
export const ENERGIA_MAX = 6; export const ENERGIA_INICIO = 2; export const ENERGIA_LEAD = 2;
/** Lead extra: custa moeda (preço na LOJA), só abre com 10 contatos no dia e no máximo 2 por dia. Sorte na roleta, sozinha, não compra lead. */
export const LEAD_EXTRA = { minContatos: 10, porDia: 2 };
/** A lambida da Nega: uma sorte que acontece no meio do dia. Pouca moeda e poucas vezes, pra não virar fonte de moeda.
 *  (Número de teste: o Beto e o Renan calibram depois. Moeda continua sem virar ponto.) */
export const SORTE_NEGA = { moedas: 5, porDia: 2 };
/** Trava contra registro falso: de cada 10 minutos valem no máximo 8 contatos, e do mesmo cliente vale um por dia.
 *  Fica abaixo de LEAD_EXTRA.minContatos de propósito: despejar registro de uma vez não abre lead extra nem a primeira faixa. */
export const RITMO = { contatos: 8, minutos: 10 };
/** Roleta: oito fatias iguais, à vista de todo mundo. Na média devolve menos do que leva: é pra gastar moeda, não pra juntar.
 *  Só mexe em moeda do jogo, que ninguém compra com dinheiro. NUNCA ligar isto a ponto, prêmio, dinheiro ou ao rodízio de leads. */
export const FATIAS = [0, 2, 0, 1, 0, 3, 0, 1]; export const APOSTAS = [5, 10, 20]; export const GIROS_DIA = 10;

// ══ MISSÕES DO DIA ══════════════════════════════════════════════════════════
export type Feito = 'cliente' | 'moeda' | 'papo' | 'chat' | 'sala' | 'gol' | 'carinho' | 'contato' | 'encontro' | 'giro' | 'foco' | 'lenha';
export interface MissaoDia { id: string; texto: string; feito: Feito; alvo: number; premio: number }
/** A primeira é sempre trabalho, e dá pra fazer até com a carteira em dia (na rua, na ligação ou no CRM) */
const POOL: MissaoDia[] = [
  { id: 'contato5', texto: 'Atende 5 clientes', feito: 'contato', alvo: 5, premio: 25 },
  { id: 'moeda15', texto: 'Junta 15 moedas na rua', feito: 'moeda', alvo: 15, premio: 10 },
  { id: 'papo2', texto: 'Conversa com 2 colegas', feito: 'papo', alvo: 2, premio: 10 },
  { id: 'chat1', texto: 'Manda um oi no chat', feito: 'chat', alvo: 1, premio: 5 },
  { id: 'sala5', texto: 'Passa em 5 salas', feito: 'sala', alvo: 5, premio: 10 },
  { id: 'gol1', texto: 'Faz um gol no campinho', feito: 'gol', alvo: 1, premio: 5 },
  { id: 'carinho1', texto: 'Faz carinho na Nega', feito: 'carinho', alvo: 1, premio: 5 },
];
/** O que move cada um. A pessoa escolhe; ninguém precisa mostrar resultado de teste. */
export type Estilo = 'competir' | 'aparecer' | 'ajudar' | 'acertar';
export const ESTILOS: { id: Estilo; nome: string; texto: string }[] = [
  { id: 'competir', nome: 'Competir', texto: 'Quero passar os outros' }, { id: 'aparecer', nome: 'Aparecer', texto: 'Gosto de gente e de palco' },
  { id: 'ajudar', nome: 'Ajudar', texto: 'Jogo pelo time' }, { id: 'acertar', nome: 'Acertar', texto: 'Quero tudo em ordem' },
];
const DO_ESTILO: Record<Estilo, MissaoDia[]> = {
  competir: [{ id: 'e-contato10', texto: 'Chega a 10 contatos', feito: 'contato', alvo: 10, premio: 35 }, { id: 'e-gol3', texto: 'Faz 3 gols no campinho', feito: 'gol', alvo: 3, premio: 15 }],
  aparecer: [{ id: 'e-papo3', texto: 'Dá um oi pra 3 colegas', feito: 'papo', alvo: 3, premio: 15 }, { id: 'e-chat3', texto: 'Anima a conversa: 3 mensagens', feito: 'chat', alvo: 3, premio: 15 }],
  ajudar: [{ id: 'e-costela8', texto: 'Faz 8 contatos pela costela da casa', feito: 'contato', alvo: 8, premio: 30 }, { id: 'e-papo2', texto: 'Pergunta pra 2 colegas se precisam de ajuda', feito: 'papo', alvo: 2, premio: 15 }],
  acertar: [{ id: 'e-foco1', texto: 'Faz um tempo de foco no coworking', feito: 'foco', alvo: 1, premio: 15 }, { id: 'e-contato8', texto: 'Registra 8 contatos', feito: 'contato', alvo: 8, premio: 30 }],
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
  hoje: Partial<Record<Feito | 'leadsExtra' | 'nega', number>>; pagas: string[]; bau: boolean; chao: number[];
}
export const bolsoVazio = (): Bolso => ({ moedas: 0, carteira: {}, comprados: [], usando: {}, sequencia: 0, ultimoDia: '', estilo: 'competir', hoje: {}, pagas: [], bau: false, chao: [] });

const sorteDoDia = (dia: string) => dia.split('-').reduce((s, p) => s * 37 + Number(p), 7);
/** Três por dia: uma de trabalho, uma igual pra casa toda e uma do jeito da pessoa */
export function missoesDoDia(dia: string, estilo: Estilo = 'competir'): MissaoDia[] {
  const n = sorteDoDia(dia); const resto = POOL.slice(1); const casa = resto[n % resto.length]; const minhas = DO_ESTILO[estilo].filter((m) => m.feito !== casa.feito);
  return [POOL[0], casa, minhas[n % minhas.length]];
}
/** Quais moedas do chão NÃO aparecem neste dia. As que aparecem são trilhas inteiras, iguais pra casa toda. */
export function chaoFora(dia: string): number[] {
  const trechos = Math.floor(CHAO.total / CHAO.porTrilha); const abertos = new Set<number>(); let n = sorteDoDia(dia);
  while (abertos.size < Math.min(CHAO.trilhas, trechos)) { n = (Math.imul(n, 1103515245) + 12345) >>> 0; abertos.add((n >>> 8) % trechos); }
  return Array.from({ length: CHAO.total }, (_, i) => i).filter((i) => !abertos.has(Math.floor(i / CHAO.porTrilha)));
}

const util = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6; const de = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
/** Vira o dia: zera os contadores e conta a sequência. Fim de semana não quebra. Moeda e item comprado ninguém perde. */
export function abrirDia(b: Bolso, dia: string): Bolso {
  if (b.ultimoDia === dia) return b; let quebrou = !b.ultimoDia;
  if (b.ultimoDia) for (const d = de(b.ultimoDia), fim = de(dia); ;) { d.setDate(d.getDate() + 1); if (d >= fim) break; if (util(d)) { quebrou = true; break; } }
  return { ...b, ultimoDia: dia, sequencia: quebrou ? 1 : b.sequencia + 1, hoje: {}, pagas: [], bau: false, chao: chaoFora(dia) };
}
export interface Efeito { bolso: Bolso; prontas: MissaoDia[]; bau: boolean }
/** Conta uma coisa feita. Moeda do chão e visita marcada pagam na hora; missão paga quando fecha, uma vez só. */
export function fazer(b: Bolso, feito: Feito, n = 1): Efeito {
  const hoje = { ...b.hoje, [feito]: (b.hoje[feito] || 0) + n }; const ms = missoesDoDia(b.ultimoDia, b.estilo); const prontas = ms.filter((m) => !b.pagas.includes(m.id) && (hoje[m.feito] || 0) >= m.alvo);
  const pagas = [...b.pagas, ...prontas.map((m) => m.id)]; const bau = !b.bau && ms.every((m) => pagas.includes(m.id)); const direto = feito === 'moeda' ? n : feito === 'lenha' ? n * MOEDA_LENHA : 0;
  return { bolso: { ...b, hoje, pagas, bau: b.bau || bau, moedas: b.moedas + direto + prontas.reduce((s, m) => s + m.premio, 0) + (bau ? PREMIO_BAU : 0) }, prontas, bau };
}
/** Fechou com um cliente da rua: entra na carteira e paga (VIP vale o triplo). Chamar ANTES de fazer(b, 'cliente'). */
export function guardarCliente(b: Bolso, e: Perfil, vip: boolean, moedas: number): Bolso { const k = vip ? `${e}+` : e; const paga = (b.hoje.cliente || 0) < CLIENTES_QUE_PAGAM; return { ...b, carteira: { ...b.carteira, [k]: (b.carteira[k] || 0) + 1 }, moedas: b.moedas + (paga ? moedas * (vip ? 3 : 1) : 0) }; }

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

/** Foco terminado: quanto paga agora. Chamar ANTES de fazer(b, 'foco'). */
export const moedasDeFoco = (b: Bolso) => ((b.hoje.foco || 0) < FOCOS_QUE_PAGAM ? MOEDA_FOCO : 0);

// ── Roleta: só moeda do jogo ────────────────────────────────────────────────
export interface Giro { fatia: number; vezes: number; ganho: number; bolso: Bolso }
export function girar(b: Bolso, aposta: number, sorte: number): Giro | null {
  if (!APOSTAS.includes(aposta) || b.moedas < aposta || (b.hoje.giro || 0) >= GIROS_DIA) return null;
  const fatia = Math.min(FATIAS.length - 1, Math.floor(sorte * FATIAS.length)); const vezes = FATIAS[fatia]; const ganho = aposta * vezes;
  return { fatia, vezes, ganho, bolso: { ...b, moedas: b.moedas - aposta + ganho, hoje: { ...b.hoje, giro: (b.hoje.giro || 0) + 1 } } };
}

/** A Nega lambeu: paga a sorte se ainda tem hoje. Sem sorte sobrando, devolve null. */
export function sorteDaNega(b: Bolso): Bolso | null { const n = b.hoje.nega || 0; if (n >= SORTE_NEGA.porDia) return null; return { ...b, moedas: b.moedas + SORTE_NEGA.moedas, hoje: { ...b.hoje, nega: n + 1 } }; }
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
export function bolsoValido(x: unknown): Bolso {
  const v = (x && typeof x === 'object' ? x : {}) as Partial<Bolso>; const b = bolsoVazio(); const num = (n: unknown) => (Number.isFinite(Number(n)) ? Math.max(0, Math.floor(Number(n))) : 0); const txt = (l: unknown) => (Array.isArray(l) ? l.filter((s): s is string => typeof s === 'string') : []);
  return { moedas: num(v.moedas), carteira: Object.fromEntries(Object.entries(v.carteira || {}).map(([k, n]) => [k, num(n)]).filter(([, n]) => n)), comprados: txt(v.comprados).filter((i) => LOJA.some((p) => p.id === i && p.tipo !== 'lead')), usando: v.usando && typeof v.usando === 'object' ? v.usando : {}, sequencia: num(v.sequencia), estilo: ESTILOS.some((e) => e.id === v.estilo) ? (v.estilo as Estilo) : b.estilo, ultimoDia: /^\d{4}-\d{2}-\d{2}$/.test(String(v.ultimoDia)) ? String(v.ultimoDia) : b.ultimoDia, hoje: Object.fromEntries(Object.entries(v.hoje && typeof v.hoje === 'object' ? v.hoje : {}).map(([k, n]) => [k, num(n)]).filter(([, n]) => n)), pagas: txt(v.pagas), bau: !!v.bau, chao: Array.isArray(v.chao) ? v.chao.filter((n) => Number.isInteger(n)) : [] };
}
