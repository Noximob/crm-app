/** Conteúdo do modo demonstração: os colegas inventados, o que eles falam e o passeio. Os clientes são os leads do Espelho. */
import type { PontoId, SalaId } from '@/lib/sede/salas';

export const COLEGAS_DEMO = [
  { id: 'a', nome: 'Ana', nivel: 6, estilo: 'competir' as const, sala: 'ligacao' as SalaId, visual: { roupa: 'nox' as const, pele: '#c98a5e', cabelo: '#241c24', camisa: '#3aa99c', corte: 1, extra: 'nenhum' as const } },
  { id: 'b', nome: 'Bruno', nivel: 4, estilo: 'aparecer' as const, sala: 'ligacao' as SalaId, visual: { roupa: 'nox' as const, pele: '#ffdcc0', cabelo: '#d59a45', camisa: '#e0a03c', corte: 0, extra: 'bone' as const } },
  { id: 'c', nome: 'Caio', nivel: 3, estilo: 'acertar' as const, sala: 'treino' as SalaId, visual: { roupa: 'nox' as const, pele: '#8a5636', cabelo: '#241c24', camisa: '#8f7cc4', corte: 4, extra: 'oculos' as const } },
  { id: 'd', nome: 'Duda', nivel: 5, estilo: 'ajudar' as const, sala: 'vitrine' as SalaId, visual: { roupa: 'nox' as const, pele: '#f0b98f', cabelo: '#6b4226', camisa: '#f4ecdf', corte: 2, extra: 'nenhum' as const } },
  { id: 'e', nome: 'Edu', nivel: 2, estilo: 'competir' as const, sala: 'churrasco' as SalaId, recado: 'Cuidando da carne', visual: { roupa: 'nox' as const, pele: '#5e3823', cabelo: '#241c24', camisa: '#c9d86a', corte: 3, extra: 'nenhum' as const } },
  { id: 'g', nome: 'Gabi', nivel: 4, estilo: 'acertar' as const, sala: 'crm' as SalaId, visual: { roupa: 'nox' as const, pele: '#ffdcc0', cabelo: '#8a5b34', camisa: '#5c8fc4', corte: 1, extra: 'oculos' as const } },
  { id: 'h', nome: 'Hugo', nivel: 3, estilo: 'ajudar' as const, sala: 'churrasco' as SalaId, recado: 'Trouxe a farofa', visual: { roupa: 'nox' as const, pele: '#f0b98f', cabelo: '#241c24', camisa: '#c9674f', corte: 0, extra: 'barba' as const } },
  { id: 'l', nome: 'Lia', nivel: 7, estilo: 'competir' as const, sala: 'quiosque' as SalaId, fora: true, folga: true, recado: 'Vendeu ontem e folgou', visual: { pele: '#c98a5e', cabelo: '#6b4226', camisa: '#e4d3b0', corte: 1, extra: 'nenhum' as const } },
  { id: 'm', nome: 'Téo', nivel: 2, estilo: 'acertar' as const, sala: 'quiosque' as SalaId, fora: true, recado: 'No dentista', visual: { pele: '#f0b98f', cabelo: '#241c24', camisa: '#7f93ad', corte: 0, extra: 'nenhum' as const } },
  { id: 'j', nome: 'Jô', nivel: 5, estilo: 'aparecer' as const, sala: 'agenda' as SalaId, visual: { roupa: 'nox' as const, pele: '#8a5636', cabelo: '#241c24', camisa: '#d98aa8', corte: 4, extra: 'nenhum' as const } },
];
export const PAPOS: Record<string, string[]> = {
  a: ['Hoje eu tô imparável!', 'Já marquei duas. E tu?', 'Bora ligar junto?'], b: ['Esse cliente vai sair, tu vai ver.', 'Me chama se precisar de ajuda na visita.'], c: ['Treinei a do "tá caro". Funciona mesmo.', 'Qual objeção tu mais escuta?'], d: ['Chegou cliente? Traz pra cá!', 'A vista desse aqui é linda.'],
  e: ['A carne tá quase, chega mais!', 'Hoje é dia de costela?'], g: ['Organizando meus atrasados aqui.', 'Zerando o vermelho do CRM.'], h: ['Senta aí, tá quase pronto!', 'Quem trouxe a batata palha?'], j: ['Marcando as visitas da semana.', 'Sábado tá lotado já!'],
};
/** Conversa que já estava rolando quando tu chegou, e o que respondem quando tu fala */
export const CHAT_INICIAL = [
  { de: 'd', nome: 'Duda', texto: 'Chegou cliente na Vitrine agora, quem pode me ajudar com a papelada?', canal: 'geral' }, { de: 'a', nome: 'Ana', texto: 'Eu! Termino essa ligação e vou aí', canal: 'geral' }, { de: 'b', nome: 'Bruno', texto: 'Faltam poucas lenhas pra costela sair, hein', canal: 'geral' },
  { de: 'h', nome: 'Hugo', texto: 'Tem strogonoff pra quem chegar', canal: 'sala:churrasco' }, { de: 'a', nome: 'Ana', texto: 'Terceira ligação seguida que atende, tô com sorte', canal: 'sala:ligacao' }, { de: 'j', nome: 'Jô', texto: 'Pauta de hoje: plantão de sábado', canal: 'sala:reuniao' },
];
export const RESPOSTAS: { se: RegExp; quem: string; diz: string }[] = [
  { se: /ajud|socorro|d[uú]vida/i, quem: 'a', diz: 'Eu ajudo! Me conta o que é.' }, { se: /vend|assin|fech/i, quem: 'b', diz: 'É isso aí! Mais um andar no prédio!' }, { se: /marquei|visita/i, quem: 'd', diz: 'Boa! Mais uma lenha na costela.' }, { se: /almo[cç]o|rango|fome|comida|cozinha/i, quem: 'h', diz: 'Vem pra cozinha, tá saindo!' }, { se: /parab/i, quem: 'j', diz: 'Merecido demais!' }, { se: /bora|vamo/i, quem: 'b', diz: 'Bora! Tô indo.' }, { se: /oi|bom dia|boa tarde|boa noite|e a[ií]/i, quem: 'g', diz: 'Oi! Chegou na hora boa.' },
];

/** O passeio: sete paradas pra entender a cidade inteira. Serve de demonstração e de primeiro dia de quem entra no time. */
export interface Parada { titulo: string; texto: string; alvo?: PontoId | { x: number; z: number }; aerea?: boolean; ms?: number }
export const PASSEIO: Parada[] = [
  { titulo: 'A cidade inteira', texto: 'Cada lugar é uma aba do CRM ou um canto da turma. O boneco de cada um fica onde a pessoa tá agora.', aerea: true, ms: 9000 },
  { titulo: 'Início', texto: 'A Janete é a gerente. Ela olha o teu CRM e diz qual é o próximo passo.', alvo: 'janete' },
  { titulo: 'Ligação Ativa', texto: 'Quem tá aqui tá com cliente na linha. Cada contato vale 1 ponto, e 10 no dia dão bônus de moeda.', alvo: 'ligacao' },
  { titulo: 'Balcão de atendimento', texto: 'Quem precisa de ti hoje espera na fila, do mais urgente pro menos. Toca em Atender e a ficha do cliente abre no CRM.', alvo: 'balcao' },
  { titulo: 'CRM', texto: 'Os teus clientes. O aviso vermelho em cima diz quantos atrasados te esperam.', alvo: 'crm' },
  { titulo: 'Churrasqueira', texto: 'Onde a turma se encontra: entra no áudio, pega uma cerveja e brinda as vendas da casa.', alvo: 'churrasco' },
  { titulo: 'Praia', texto: 'Cada visita marcada põe lenha na costela. No mar, a ponte de cada prédio cresce a cada venda. Na rede, descansa quem tá fora.', alvo: { x: 40.2, z: 17.2 }, ms: 9500 },
];
