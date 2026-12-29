/**
 * A RUA — cada cliente que precisa de ti hoje está andando pela cidade, com um
 * sinal em cima da cabeça. Achar e atender É fazer o trabalho: resolveu no CRM,
 * tu fecha com um aperto de mão e ele entra na tua carteira.
 * Regra pura (sem banco e sem 3D): `node src/lib/__tests__/rua.test.mjs`.
 */
import type { Visual } from './salas';

export type Perfil = 'novo' | 'atrasado' | 'retorno' | 'visita' | 'proposta' | 'sumido' | 'dono' | 'duvida' | 'venda';
export type Raridade = 'comum' | 'raro' | 'lendário';
export interface Ficha { id: Perfil; nome: string; oque: string; historia: string; cor: string; sinal: string; raridade: Raridade; /** moedas ao fechar */ moedas: number }

export const FICHAS: Ficha[] = [
  { id: 'novo', nome: 'O Apressado', oque: 'Lead novo', historia: 'Chegou agora e tá com pressa. Se tu demora, ele acha outro corretor.', cor: '#ffc93c', sinal: '!', raridade: 'raro', moedas: 15 },
  { id: 'atrasado', nome: 'O Esquecido', oque: 'Cliente atrasado', historia: 'Pediu retorno e ficou esperando. Ainda dá tempo de virar esse jogo.', cor: '#e5533d', sinal: 'relogio', raridade: 'comum', moedas: 6 },
  { id: 'retorno', nome: 'O Combinado', oque: 'Retorno de hoje', historia: 'Marcou hora pra tu ligar. Tá com o telefone na mão.', cor: '#3f8fd8', sinal: 'fone', raridade: 'comum', moedas: 8 },
  { id: 'visita', nome: 'O Visitante', oque: 'Visita de hoje', historia: 'Já saiu de casa pra ver o imóvel. Confirma e recebe bem.', cor: '#f08a3c', sinal: 'casa', raridade: 'raro', moedas: 12 },
  { id: 'proposta', nome: 'O Negociador', oque: 'Proposta aberta', historia: 'Quer comprar, mas quer sentir que fez um bom negócio.', cor: '#8a6fd1', sinal: 'papel', raridade: 'raro', moedas: 12 },
  { id: 'sumido', nome: 'O Sumido', oque: 'Sem próximo passo', historia: 'Ninguém marcou o próximo passo com ele. Se ninguém chama, ele esfria e compra com outro.', cor: '#34d399', sinal: '?', raridade: 'comum', moedas: 5 },
  { id: 'dono', nome: 'O Proprietário', oque: 'Imóvel pra captar', historia: 'Tenta vender sozinho faz meses. Precisa de alguém que resolva.', cor: '#2fa36f', sinal: 'chave', raridade: 'comum', moedas: 8 },
  { id: 'duvida', nome: 'O Difícil', oque: 'Objeção de treino', historia: 'Tem sempre um "mas". Quem aprende a responder ele, responde qualquer um.', cor: '#4b5a78', sinal: '?', raridade: 'comum', moedas: 6 },
  { id: 'venda', nome: 'O Cliente da Vida', oque: 'Venda assinada', historia: 'Assinou, saiu feliz e já indicou dois amigos.', cor: '#e8b23a', sinal: 'estrela', raridade: 'lendário', moedas: 50 },
];
export const fichaDe = (e: Perfil): Ficha => FICHAS.find((f) => f.id === e)!;

/**
 * O QUE FAZER com cada um, em passos curtos. É o trabalho do CRM: a cidade só mostra quem precisa.
 * `crm`: a ficha onde se resolve (a do cliente ou Captações). `feito`: o que a pessoa vê quando resolve.
 */
export interface Tarefa { titulo: string; passos: string[]; feito: string; crm: 'ficha' | 'captacoes' | null }
export const TAREFA: Record<Perfil, Tarefa> = {
  novo: { titulo: 'Responde antes dos outros', passos: ['Abre a ficha no CRM', 'Liga ou chama no WhatsApp', 'Registra o contato'], feito: 'Contato registrado', crm: 'ficha' },
  atrasado: { titulo: 'Tá esperando tua resposta', passos: ['Abre a ficha no CRM', 'Faz o contato', 'Conclui ou remarca a tarefa que venceu'], feito: 'Atraso resolvido', crm: 'ficha' },
  retorno: { titulo: 'Tu combinou de ligar hoje', passos: ['Abre a ficha no CRM', 'Liga no horário combinado', 'Registra e marca o próximo passo'], feito: 'Retorno feito', crm: 'ficha' },
  visita: { titulo: 'A visita é hoje', passos: ['Abre a ficha no CRM', 'Confirma e manda a localização', 'Depois da visita, marca como feita'], feito: 'Visita confirmada', crm: 'ficha' },
  proposta: { titulo: 'A negociação parou', passos: ['Abre a ficha no CRM', 'Fala com quem decide', 'Marca o próximo passo da negociação'], feito: 'Próximo passo marcado', crm: 'ficha' },
  sumido: { titulo: 'Tá sem próximo passo', passos: ['Abre a ficha no CRM', 'Faz o contato', 'Marca o próximo passo'], feito: 'Próximo passo marcado', crm: 'ficha' },
  dono: { titulo: 'Imóvel pra captar', passos: ['Abre Captações', 'Fala com o proprietário', 'Anota o que vocês combinaram'], feito: 'Captação encaminhada', crm: 'captacoes' },
  duvida: { titulo: 'Treino de objeção', passos: ['Escuta o "mas" dele', 'Escolhe a melhor resposta'], feito: 'Objeção respondida', crm: null },
  venda: { titulo: 'Cliente feliz', passos: ['Recebe o cumprimento'], feito: 'Indicação anotada', crm: null },
};
/** Como chamar o cliente na conversa: o primeiro nome, ou "Dona Célia" quando vem com Dona, Seu ou Dr. */
export const comoChamar = (nome: string) => { const p = nome.trim().split(/\s+/); return /^(dona|seu|sr\.?|sra\.?|dr\.?|dra\.?)$/i.test(p[0]) && p[1] ? `${p[0]} ${p[1]}` : p[0]; };
/** Em que etapa do funil a ficha de demonstração mostra cada um */
export const ETAPA_DO_PERFIL: Record<Perfil, number> = { novo: 0, atrasado: 1, retorno: 1, visita: 2, proposta: 3, sumido: 1, dono: 0, duvida: 1, venda: 4 };

export interface Solto { id: string; perfil: Perfil; nome: string; nota: string; x: number; z: number; vip: boolean; /** página do cliente (só no CRM de verdade) */ rota?: string; visual?: Visual }
/** O que o CRM sabe de um cliente meu, já mastigado */
export interface Pendencia { id: string; nome: string; nota?: string; rota?: string; venceMs?: number | null; visita?: boolean; emNegociacao?: boolean; /** quando o CRM já sabe quem é, a rua não adivinha pelo prazo */ perfil?: Perfil }

const semente = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** Um em cada 16 é VIP. É sorteado pelo cliente, então não dá pra ficar tentando de novo. */
export const ehVip = (id: string) => semente(`brilho:${id}`) % 16 === 0;

/** Cantos da cidade onde os clientes ficam */
export const CANTOS: [number, number][] = [
  [-19, 9.2], [-10.2, 11.4], [9.8, 11.2], [19.6, 11.3], [33.6, 11.4], [-33.8, 11.2], [-24.6, -6.2], [-9.4, -6.6], [12.2, -6.4], [27.6, -6.3], [-21.2, 1.4], [8.9, 3.4], [21, 3.2], [-8.8, 3.6], [-23.4, 19.4], [-9.8, 19.6], [4.8, 20], [18.8, 19.8],
  [-28.4, 26.2], [-7.4, 26.4], [1, 25.2], [16.6, 26.2], [27.4, 26.4], [39.6, 1.2], [40.8, 11.6], [44.6, 16.8], [39.4, 31.4], [44.4, 34.6], [-33.6, 32.2], [-35.8, 37.6], [10.6, 38.4], [31.6, 37.8], [-10.4, 32.6], [44.8, -13.6], [38, -17.6], [32.4, 22.8],
];
/** Dá um canto pra cada um, sempre o mesmo pro mesmo cliente no mesmo dia, sem dois no mesmo lugar */
export function espalhar<T extends { id: string }>(lista: T[], dia: string): (T & { x: number; z: number })[] {
  const usadas = new Set<number>();
  return lista.slice(0, CANTOS.length).map((b) => { let i = semente(`${dia}:${b.id}`) % CANTOS.length; while (usadas.has(i)) i = (i + 1) % CANTOS.length; usadas.add(i); return { ...b, x: CANTOS[i][0], z: CANTOS[i][1] }; });
}

/** Pendências do CRM → gente na rua, do mais urgente pro menos, sem lotar a cidade */
export function clientesNaRua(ps: Pendencia[], agoraMs: number, max = 12): Solto[] {
  const d = new Date(agoraMs); const dia = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; const fim = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  // a ordem do Plano de ação do CRM: o novo e o atrasado na frente, os de hoje, a proposta parada e, por último, o esquecido (sem próximo passo)
  const peso: Record<string, number> = { novo: 0, atrasado: 1, visita: 2, retorno: 3, proposta: 4, sumido: 5, dono: 6 };
  const lista = ps.flatMap((p): (Omit<Solto, 'x' | 'z'> & { vence: number })[] => {
    const v = p.venceMs || 0; let perfil: Perfil | null = p.perfil || null; let nota = p.nota || '';
    if (perfil) { /* já veio decidido */ } else if (v && v < agoraMs) { perfil = 'atrasado'; const n = Math.floor((agoraMs - v) / 86_400_000); nota = nota || (n < 1 ? 'Venceu hoje' : n === 1 ? 'Atrasado há 1 dia' : `Atrasado há ${n} dias`); } else if (v && v < fim) { perfil = p.visita ? 'visita' : 'retorno'; const h = new Date(v); nota = nota || `Hoje às ${h.getHours()}h${h.getMinutes() ? String(h.getMinutes()).padStart(2, '0') : ''}`; } else if (p.emNegociacao && !v) { perfil = 'proposta'; nota = nota || 'Proposta sem próximo passo marcado'; }
    return perfil ? [{ id: p.id, perfil, nome: p.nome, nota, vip: ehVip(p.id), rota: p.rota, vence: v || Infinity }] : [];
  }).sort((a, b) => peso[a.perfil] - peso[b.perfil] || (a.vence === b.vence ? 0 : a.vence - b.vence)).slice(0, max);
  return espalhar(lista, dia).map(({ vence: _v, ...b }) => b);
}
