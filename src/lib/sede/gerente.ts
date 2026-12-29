/**
 * A JANETE — a gerente da Sede. Olha o dia do corretor e diz o que fazer agora.
 * Regra pura (sem banco e sem tela): `node src/lib/__tests__/gerente.test.mjs`.
 *
 * A ordem é a do dinheiro: cliente esperando agora > cliente esquecido >
 * compromisso de hoje > proposta aberta > agenda vazia > treino > captar.
 */
import type { SalaId } from './salas';

export interface Dia {
  /** lead novo esperando alguém aceitar */
  leadEsperando?: boolean;
  /** tarefas vencidas na minha carteira */
  atrasadas: number;
  /** visitas e reuniões de hoje que ainda não aconteceram */
  hoje?: { nome: string; hora: string }[];
  /** clientes meus em negociação */
  propostas?: number;
  /** os "leads esquecidos" do CRM: abertos e sem próximo passo marcado (fora a negociação) */
  esquecidos?: number;
  /** o que EU marquei nesta semana */
  marquei: number;
  /** fiz o treino da semana? (undefined = não dá pra saber) */
  treinei?: boolean;
  /** cliente que está comigo agora (só na demonstração) */
  comigo?: { nome: string; vai: 'vitrine' | 'war' };
}
export interface Passo { id: string; sala: SalaId; texto: string; porque: string }

/** Uma visita marcada por semana é o piso de quem quer vender no trimestre */
export const PISO_SEMANA = 1;

export function proximosPassos(d: Dia, max = 3): Passo[] {
  const p: Passo[] = [];
  if (d.comigo) p.push(d.comigo.vai === 'vitrine'
    ? { id: 'mostrar', sala: 'vitrine', texto: `Leva ${d.comigo.nome} até a Vitrine`, porque: 'O cliente veio até aqui. Mostra o que ele pediu, não o que sobrou.' }
    : { id: 'proposta', sala: 'war', texto: `Monta a proposta com ${d.comigo.nome} no Andamento dos Leads`, porque: 'Ele gostou agora. Amanhã tu começa a convencer de novo.' });
  if (d.leadEsperando) p.push({ id: 'lead', sala: 'crm', texto: 'Tem lead novo esperando', porque: 'Ele tá com o celular na mão agora. Chega primeiro.' });
  if (d.atrasadas > 0) p.push({ id: 'atraso', sala: 'crm', texto: d.atrasadas === 1 ? 'Resolve 1 cliente atrasado' : `Resolve ${d.atrasadas} clientes atrasados`, porque: 'Cada atraso é alguém que ficou esperando a tua resposta.' });
  const h = d.hoje || [];
  if (h.length) p.push({ id: 'hoje', sala: 'agenda', texto: `Confirma com ${h[0].nome}, hoje às ${h[0].hora}`, porque: h.length > 1 ? `Tu tem ${h.length} compromissos hoje. Confirma um por um.` : 'Uma mensagem agora evita ficar esperando sozinho.' });
  if (d.propostas) p.push({ id: 'aberta', sala: 'war', texto: d.propostas === 1 ? 'Tem 1 proposta em aberto' : `Tem ${d.propostas} propostas em aberto`, porque: 'Combina o próximo passo com data. Proposta parada esfria.' });
  if (d.esquecidos) p.push({ id: 'esquecidos', sala: 'crm', texto: d.esquecidos === 1 ? 'Acorda 1 cliente esquecido' : `Acorda ${d.esquecidos} clientes esquecidos`, porque: 'Tá sem próximo passo. Se ninguém chama, ele esfria e compra com outro.' });
  if (!d.comigo && d.marquei < PISO_SEMANA) p.push({ id: 'marcar', sala: 'ligacao', texto: 'Marca uma visita', porque: 'Tua semana ainda tá sem visita marcada. É daí que sai a venda.' });
  if (d.treinei === false) p.push({ id: 'treino', sala: 'treino', texto: 'Faz o treino da semana', porque: 'É curto, e a próxima ligação já sai melhor.' });
  if (!d.comigo && d.marquei >= PISO_SEMANA) p.push({ id: 'mais', sala: 'ligacao', texto: 'Marca mais uma visita', porque: 'Tu já pegou o ritmo. Aproveita.' });
  p.push({ id: 'captar', sala: 'captacao', texto: 'Procura um imóvel pra captar', porque: 'Imóvel teu na Vitrine faz o cliente vir atrás de ti.' });
  return p.slice(0, max);
}

/** O que ela fala quando tu chega no balcão */
export function saudacao(nome: string, hora: number, d: Dia): string {
  const oi = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'; const n = nome.trim().split(/\s+/)[0] || 'chefe';
  if (d.comigo) return `${oi}, ${n}! ${d.comigo.nome} tá contigo. Não deixa esfriar.`;
  if (d.leadEsperando) return `${oi}, ${n}! Corre que tem lead esperando.`;
  if (d.atrasadas > 5) return `${oi}, ${n}. A fila tá grande. Vamos do mais antigo pro mais novo.`;
  if (d.atrasadas > 0) return `${oi}, ${n}! Tira os atrasos da frente e o dia fica leve.`;
  if (d.marquei === 0) return `${oi}, ${n}! Teu CRM tá em dia. Agora é encher a agenda.`;
  return `${oi}, ${n}! Tu tá embalado. Segue assim.`;
}
