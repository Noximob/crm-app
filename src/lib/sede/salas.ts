/**
 * A SEDE — a planta do mundo. Cada aba do CRM é um lugar aqui.
 * Mudar sala de lugar, cor, nome ou rota é SÓ neste arquivo.
 *
 * x cresce pra direita, z cresce pra perto da câmera, unidade ~ 1 metro.
 * Toda sala com parede abre pra baixo (sul), como casa de boneca.
 */
export type SalaId =
  | 'recepcao' | 'crm' | 'ligacao' | 'agenda' | 'treino' | 'vitrine' | 'calculadora' | 'captacao' | 'war'
  | 'trofeus' | 'mesa' | 'cofre' | 'churrasco' | 'stand' | 'locacao' | 'gerencia' | 'maquinas' | 'cozinha' | 'academia' | 'coworking' | 'reuniao' | 'reuniao2' | 'quiosque' | 'roleta';
/** Onde dá pra apertar o botão: uma sala ou a gerente */
export type PontoId = SalaId | 'janete';
/** Tudo com que dá pra interagir: sala, gerente, cliente na rua, colega, um lugar pra sentar (ou deitar) e a Nega */
export type AlvoId = PontoId | `cliente:${string}` | `gente:${string}` | `assento:${number}` | 'cao:nega';

export type Piso = 'madeira' | 'carpete' | 'ladrilho' | 'pedra' | 'cimento' | 'metal';
export type Pose = 'pe' | 'senta' | 'liga' | 'danca' | 'corre' | 'peso' | 'dorme';
/** O lugar diz como a pessoa está: é a regra de convivência da Sede */
export type Tom = 'leve' | 'foco' | 'reuniao' | 'fora';
export interface Clima { tom: Tom; estado: string; como: string }
/** Quem pode ver a sala. Sem isso, todo mundo vê. */
export type Permissao = 'admin' | 'dev' | 'locacao' | 'ayra';

export interface Sala {
  id: SalaId;
  nome: string;
  /** Nome curto pro mapa */
  curto?: string;
  /** O que o botão diz quando o boneco chega perto */
  acao: string;
  /** Qual aba do CRM é esta */
  aba: string;
  /** Página que abre na janela (sem rota = só existe na Sede) */
  rota?: string;
  so?: Permissao;
  cor: string;
  parede: string;
  piso: [Piso, string];
  x: number; z: number; w: number; d: number;
  /** Onde o boneco para, e pra onde olha (radianos; 0 = olha pra câmera) */
  ponto: [number, number];
  giro: number;
  pose?: Pose;
  /** O que se ganha aqui. Lugar de resenha não rende nada, de propósito. */
  rende?: string;
  /** Como fica quem está aqui (sem isto: pode chamar) */
  clima?: Clima;
  /** Entrou, entrou no áudio com quem tá aqui (estilo sala de voz) */
  voz?: boolean;
  /** Lugar de gente: abre conversa, não aba do CRM */
  social?: boolean;
  /** Área sem parede */
  aberta?: boolean;
  /** Lugares dos colegas, relativos ao centro: [x, z, giro, pose] */
  lugares: [number, number, number, Pose][];
}

const N = Math.PI; // olhando pro fundo (de costas pra câmera)

export const SALAS: Sala[] = [
  // ── fileira do fundo ──
  { id: 'treino', rende: 'Resposta pronta pra próxima ligação', nome: 'Treino', acao: 'Treinar', aba: 'Treinamentos', rota: '/dashboard/treino', cor: '#25d0b8', parede: '#93a596', piso: ['carpete', '#5f8f8b'],
    x: -30, z: -15, w: 12, d: 9, ponto: [-30, -12.6], giro: N,
    lugares: [[-3.6, 0.1, N, 'senta'], [-1.9, 0.1, N, 'senta'], [1.9, 0.1, N, 'senta'], [3.6, 1.9, N, 'senta'], [-3.6, 1.9, N, 'senta']] },
  { id: 'ligacao', voz: true, rende: '1 ponto por contato, até 20 por dia', nome: 'Sala de ligação', acao: 'Ligar', aba: 'Ligação Ativa', rota: '/dashboard/ligacao-ativa', cor: '#ffb020', parede: '#c69a68', piso: ['madeira', '#c89a6c'],
    x: -13.5, z: -15, w: 17, d: 9, ponto: [-13.5, -13.55], giro: N, pose: 'liga', clima: { tom: 'foco', estado: 'Ligando', como: 'Tá com cliente na linha. Manda mensagem.' },
    lugares: [[-6.1, -1.05, N, 'liga'], [-3.05, -1.05, N, 'liga'], [3.05, -1.05, N, 'liga'], [6.1, -1.05, N, 'liga'], [-6.1, 2.75, N, 'liga'], [6.1, 2.75, N, 'liga']] },
  { id: 'crm', rende: '5 pontos no dia que fecha sem atraso', nome: 'Central do CRM', acao: 'Abrir meus clientes', aba: 'CRM', rota: '/dashboard/crm', cor: '#ff4d7d', parede: '#bd9a8c', piso: ['madeira', '#b58462'],
    x: 4.5, z: -15, w: 15, d: 9, ponto: [4.5, -13.2], giro: N,
    lugares: [[-5.2, 0.2, N, 'pe'], [-2.6, 1.6, N, 'pe'], [3, 1.4, N, 'pe'], [5.4, 0, N, 'pe']] },
  { id: 'war', rende: '15 por proposta, 100 por venda', nome: 'War Room', acao: 'Abrir as propostas', aba: 'CRM, em andamento', rota: '/dashboard/crm/andamento', cor: '#ff3f4f', parede: '#8a6257', piso: ['cimento', '#7d7672'],
    x: 21.5, z: -15, w: 13, d: 9, ponto: [21.5, -11.7], giro: N,
    lugares: [[-3, 0.6, 1.9, 'pe'], [3, 0.6, -1.9, 'pe'], [-2.4, -2, 0.9, 'pe'], [2.4, -2, -0.9, 'pe']] },

  // ── fileira do meio ──
  { id: 'trofeus', nome: 'Sala dos troféus', acao: 'Ver o placar', aba: 'O Jogo', rota: '/dashboard/jogo', cor: '#ffd04a', parede: '#b58d5a', piso: ['madeira', '#9b7450'],
    x: -30, z: 1, w: 12, d: 8.5, ponto: [-30, 2.9], giro: N,
    lugares: [[-2.6, 2.2, 2.7, 'pe'], [2.8, 2, -2.7, 'pe']] },
  { id: 'agenda', rende: '20 por visita marcada', nome: 'Agenda', acao: 'Ver a semana', aba: 'Agenda', rota: '/dashboard/agenda', cor: '#ff9a6b', parede: '#ff9a6b', piso: ['pedra', '#dfd3c2'],
    x: -15, z: 1, w: 9, d: 6.4, ponto: [-15, 2.6], giro: N, aberta: true,
    lugares: [[-2.6, 1.6, 2.6, 'pe'], [2.6, 1.6, -2.6, 'pe']] },
  { id: 'recepcao', nome: 'Recepção', acao: 'Ver o meu dia', aba: 'Início', rota: '/dashboard', cor: '#ff7ab0', parede: '#ff7ab0', piso: ['pedra', '#e0d6c8'],
    x: 0, z: 0.6, w: 14, d: 9, ponto: [3.3, 2.7], giro: N, aberta: true,
    lugares: [[-5, 2.6, 2.4, 'pe'], [5.4, 2.8, -2.4, 'pe'], [-5.4, -1, 1.6, 'pe']] },
  { id: 'stand', rende: 'Reserva no teu nome', nome: 'Stand do lançamento', curto: 'Stand', acao: 'Entrar no lançamento', aba: 'Ayra', rota: '/dashboard/ayra', so: 'ayra', cor: '#ff62d0', parede: '#ff62d0', piso: ['pedra', '#dfd8ce'],
    x: 15, z: 1, w: 9, d: 6.4, ponto: [15, 2.9], giro: N, aberta: true,
    lugares: [[-3, 1.5, 2.6, 'pe'], [3, 1.5, -2.6, 'pe']] },
  { id: 'vitrine', rende: '30 por visita feita', nome: 'Vitrine', acao: 'Mostrar imóveis', aba: 'Materiais de apoio', rota: '/dashboard/materiais', cor: '#4fb4ff', parede: '#c3c6c4', piso: ['ladrilho', '#e6ebee'],
    x: 29, z: 1, w: 13, d: 8.5, ponto: [29, 2.7], giro: N, clima: { tom: 'foco', estado: 'Mostrando imóvel', como: 'Pode estar com cliente. Chama por mensagem.' },
    lugares: [[-4.6, 1.1, N, 'pe'], [4.6, 1.1, N, 'pe'], [-2.2, 2.9, 2.6, 'pe']] },

  // ── fileira da frente ──
  { id: 'mesa', nome: 'Minha sala', acao: 'Entrar na minha sala', aba: 'Brello', rota: '/dashboard/brello', cor: '#b48cff', parede: '#8f99a8', piso: ['madeira', '#b08f78'],
    x: -30, z: 17.5, w: 11, d: 8.5, ponto: [-30, 17.5], giro: N, pose: 'senta', clima: { tom: 'foco', estado: 'Na sala particular', como: 'Bate na porta antes.' }, lugares: [] },
  { id: 'cofre', nome: 'Cofre', acao: 'Ver a comissão', aba: 'Comissões', rota: '/dashboard/comissoes', cor: '#3fe08a', parede: '#a9b3a8', piso: ['ladrilho', '#7d9a88'],
    x: -16.5, z: 17.5, w: 11, d: 8.5, ponto: [-16.5, 17.2], giro: N, lugares: [[3.4, 1.6, -2.6, 'pe']] },
  { id: 'calculadora', nome: 'Calculadora', acao: 'Fazer a conta', aba: 'Calculadora', rota: '/dashboard/calculadora', cor: '#4fe0ea', parede: '#97a9ae', piso: ['cimento', '#a9bfc4'],
    x: -2.5, z: 17.5, w: 12, d: 8.5, ponto: [-2.5, 18.6], giro: N, lugares: [[-4, 1.8, 2.5, 'pe'], [4, 1.8, -2.5, 'pe']] },
  { id: 'locacao', nome: 'Locação', acao: 'Ver os aluguéis', aba: 'Setor de Locação', rota: '/dashboard/locacao', so: 'locacao', cor: '#ffc46b', parede: '#bd8068', piso: ['madeira', '#b0835e'],
    x: 11.5, z: 17.5, w: 11, d: 8.5, ponto: [11.5, 17.9], giro: N, lugares: [[-3.4, 1.8, 2.5, 'pe']] },
  { id: 'churrasco', voz: true, rende: 'Sem ponto. Aqui é resenha', nome: 'Churrasqueira', acao: 'Brindar', aba: 'Só na Sede', cor: '#ff8a3d', parede: '#ff8a3d', piso: ['madeira', '#b0764a'],
    x: 28.5, z: 18, w: 16, d: 9, ponto: [30.2, 21.1], giro: N, aberta: true, social: true, clima: { tom: 'leve', estado: 'Fazendo uma carne', como: 'Papo leve. Pode chegar.' },
    lugares: [[-0.6, 1.5, N, 'danca'], [1.8, 1.7, N, 'danca'], [4.4, 1.6, N, 'danca'], [-2.6, 0.4, 1.6, 'danca'], [5.6, -0.6, -1.6, 'danca'], [-4.6, 1.8, 2.4, 'danca']] },

  // ── gestão ──
  { id: 'gerencia', nome: 'Sala do gerente', acao: 'Gerenciar o time', aba: 'Área do administrador', rota: '/dashboard/admin', so: 'admin', cor: '#ffe08a', parede: '#7f6048', piso: ['madeira', '#8f6a4c'],
    x: -21, z: 33.5, w: 17, d: 9, ponto: [-21, 34.6], giro: N, lugares: [[-5.6, 2, 2.4, 'pe'], [5.6, 2, -2.4, 'pe']] },
  { id: 'maquinas', nome: 'Sala das máquinas', acao: 'Mexer no sistema', aba: 'Desenvolvedor', rota: '/dashboard/developer', so: 'dev', cor: '#3dff9e', parede: '#7a878b', piso: ['metal', '#74868d'],
    x: -2, z: 33.5, w: 12, d: 9, ponto: [-2, 34.4], giro: N, lugares: [[3.6, 1.6, -2.4, 'pe']] },


  // ── rua da convivência: aqui o lugar conta como tu tá ──
  { id: 'academia', rende: 'Sem ponto. Cuida de ti', nome: 'Academia', acao: 'Avisar que tá treinando', aba: 'Só na Sede', social: true, cor: '#c6f24e', parede: '#b2b5ad', piso: ['carpete', '#6b7270'],
    x: -29.5, z: 50.5, w: 13, d: 9, ponto: [-29.5, 53.1], giro: N, pose: 'peso', clima: { tom: 'fora', estado: 'Na academia', como: 'Treinando de verdade. Responde quando der.' },
    lugares: [[-4.2, -1.55, N, 'corre'], [-1.8, -1.55, N, 'corre'], [3.4, 0.6, 0.5, 'peso'], [1.2, 2.3, -0.4, 'peso']] },
  { id: 'coworking', rende: '10 moedas por tempo de foco', nome: 'Coworking', acao: 'Sentar pra trabalhar', aba: 'Só na Sede', social: true, cor: '#7cc4ff', parede: '#cdb189', piso: ['madeira', '#c7a27c'],
    x: -12.5, z: 50.5, w: 17, d: 9, ponto: [-12.5, 51.75], giro: N, pose: 'senta', clima: { tom: 'foco', estado: 'No computador', como: 'Trabalhando. Manda mensagem antes de chamar.' },
    lugares: [[-5.6, -1.25, N, 'senta'], [-2.8, -1.25, N, 'senta'], [2.8, -1.25, N, 'senta'], [5.6, -1.25, N, 'senta'], [-5.6, 2.35, N, 'senta'], [5.6, 2.35, N, 'senta']] },
  { id: 'cozinha', voz: true, rende: 'Sem ponto. Aqui é resenha', nome: 'Cozinha', acao: 'Sentar com a galera', aba: 'Só na Sede', social: true, cor: '#ffb36b', parede: '#eee8dc', piso: ['ladrilho', '#f3e2cc'],
    x: 3.5, z: 50.5, w: 11, d: 9, ponto: [3.5, 53.95], giro: N, clima: { tom: 'leve', estado: 'Na cozinha', como: 'Fazendo um rango. Papo leve, pode chegar.' },
    lugares: [[-1.9, 0.9, 1.57, 'senta'], [1.9, 0.9, -1.57, 'senta'], [-1.9, 2.2, 1.57, 'senta'], [1.9, 2.2, -1.57, 'senta'], [-2.9, -2.4, N, 'pe'], [0.8, -2.4, N, 'pe']] },
  { id: 'reuniao', voz: true, nome: 'Reunião 1', acao: 'Entrar na reunião', aba: 'Só na Sede', social: true, cor: '#ff9ad5', parede: '#8a7d86', piso: ['carpete', '#5f606b'],
    x: 16, z: 50.5, w: 9, d: 9, ponto: [16, 53.35], giro: N, pose: 'senta', clima: { tom: 'reuniao', estado: 'Em reunião', como: 'Porta fechada. Bate antes de entrar.' },
    lugares: [[-2.1, -0.9, 1.57, 'senta'], [2.1, -0.9, -1.57, 'senta'], [-2.1, 0.7, 1.57, 'senta'], [2.1, 0.7, -1.57, 'senta']] },
  { id: 'reuniao2', voz: true, nome: 'Reunião 2', acao: 'Entrar na reunião', aba: 'Só na Sede', social: true, cor: '#9ad0ff', parede: '#77899a', piso: ['carpete', '#55657a'],
    x: 27, z: 50.5, w: 9, d: 9, ponto: [27, 53.35], giro: N, pose: 'senta', clima: { tom: 'reuniao', estado: 'Em reunião', como: 'Porta fechada. Bate antes de entrar.' },
    lugares: [[-2.1, -0.9, 1.57, 'senta'], [2.1, -0.9, -1.57, 'senta'], [-2.1, 0.7, 1.57, 'senta'], [2.1, 0.7, -1.57, 'senta']] },

  // ── praia ──
  { id: 'roleta', nome: 'Roleta', acao: 'Girar a roleta', aba: 'Só na Sede', cor: '#ff7a5c', parede: '#ff7a5c', piso: ['madeira', '#c79a6b'],
    x: 34.2, z: 24.7, w: 4.4, d: 3.4, ponto: [34.2, 26.1], giro: N, aberta: true, lugares: [[-1.5, 1.2, 2.6, 'pe']] },
  { id: 'quiosque', rende: 'Gasta moeda, não dá ponto', nome: 'Quiosque', acao: 'Ver a lojinha', aba: 'Só na Sede', cor: '#5fe3c0', parede: '#5fe3c0', piso: ['madeira', '#d9ad74'],
    x: 41.8, z: 24.6, w: 7, d: 5.4, ponto: [41.8, 26.1], giro: N, aberta: true, clima: { tom: 'leve', estado: 'Na praia', como: 'Caminhando na orla. Boa hora pra ligar.' }, lugares: [[-2.4, 1.6, 2.6, 'pe'], [2.4, 1.5, -2.6, 'pe']] },
  { id: 'captacao', rende: 'Imóvel novo na Vitrine', nome: 'Mirante', acao: 'Procurar imóvel pra captar', aba: 'Captações', rota: '/dashboard/captacoes', cor: '#ffe45c', parede: '#ffe45c', piso: ['madeira', '#d8b27a'],
    x: 40.5, z: -8, w: 8, d: 7, ponto: [40.5, -4.9], giro: N, aberta: true, lugares: [[-2.6, 2.6, 2.4, 'pe']] },
];
export const salaDe = (id: SalaId): Sala => SALAS.find((s) => s.id === id)!;
export const climaDe = (id: SalaId): Clima => { const s = salaDe(id); return s.clima || { tom: 'leve', estado: s.aberta ? `Perto: ${s.nome}` : s.nome, como: 'Pode chamar.' }; };
export const COR_TOM: Record<Tom, string> = { leve: '#3fd07f', foco: '#ffc22e', reuniao: '#ff4d6d', fora: '#a99fc0' };
/** "Onde tu tá agora?": os atalhos de quem abre pelo celular */
export const ONDE_TO: { t: string; sala: SalaId }[] = [{ t: 'No computador', sala: 'coworking' }, { t: 'Ligando', sala: 'ligacao' }, { t: 'Com cliente', sala: 'vitrine' }, { t: 'Em reunião', sala: 'reuniao' }, { t: 'Na cozinha', sala: 'cozinha' }, { t: 'Na academia', sala: 'academia' }, { t: 'Na praia', sala: 'quiosque' }, { t: 'Fazendo uma carne', sala: 'churrasco' }];

/** A gerente: fica atrás do balcão e diz o que fazer agora */
export const JANETE = { nome: 'Janete', x: 0, z: -0.35, ponto: [0, 2.75] as [number, number], cor: '#ff7ab0' };

/** Limites de onde dá pra andar */
export const MUNDO = { x0: -80, x1: 46, z0: -20.5, z1: 64.6 };
/** O terreno da Nox, como é de verdade: 32 m de frente por 54 de fundo, de frente pra rua (sul), à esquerda da cidade.
 *  Na frente a imobiliária, depois o gramadão, o muro cinza com o portão automático, as três casas e a kitnet no fundo. */
export const TERRENO = { x0: -76, x1: -44, z0: 3, z1: 57 };
export const ESCRITORIO = { x: -62, z: 50.5, w: 20, d: 11 };
export const MURO_Z = 30; export const PORTAO = { x: -60, w: 4.4 };
export const CASAS: [number, number][] = [[-70.2, 21], [-60, 21], [-49.8, 21]];
export const KITNET = { x: -68, z: 8, w: 5.6, d: 7 };
export const CASINHA_NEGA = { x: -50.5, z: 38.5 };
/** A rua da frente da Nox, que segue até a praia */
export const RUA_DA_FRENTE = { x0: -80, x1: 37, z0: 58.2, z1: 63.6 };
/** Onde a pessoa aparece quando vai pra Nox pelo mapa: na calçada, de frente pra porta */
export const PORTA_DA_NOX: [number, number] = [-64.6, 57.6];
export const PREDIO = { x: -4, z: -27 };
export const CAMPINHO = { x: 21.4, z: 33.5, w: 16.6, d: 9.5 };
/** O fogo de chão da meta da semana */
export const FOGO = { x: 42.9, z: 14.4 };

/** Quem tá fora descansa na rede, com o nome e o recado. Sem hora e sem "visto por último". */
export const REDES: [number, number][] = [[41.4, 42], [45, 42.6], [41.4, 45], [45, 45.6], [41.4, 48], [45, 48.6], [41.4, 51], [45, 51.600]];

/** Abas da área do administrador, na mesma divisão da tela */
export const ABAS_ADMIN: { grupo: string; itens: [string, string][] }[] = [
  { grupo: 'Time e leads', itens: [['Central de Leads', '/dashboard/admin/importar-leads'], ['CRM e agenda do corretor', '/dashboard/admin/corretor'], ['Distribuição de anúncios', '/dashboard/admin/distribuicao-ads'], ['Brello da equipe', '/dashboard/admin/brello-equipe']] },
  { grupo: 'Acompanhamento', itens: [['Meets e visitas', '/dashboard/admin/meets-visitas'], ['Financeiro', '/dashboard/admin/financeiro'], ['Relatórios', '/dashboard/admin/relatorios'], ['Auditoria de atendimento', '/dashboard/admin/auditoria']] },
  { grupo: 'Imobiliária', itens: [['Agenda imobiliária', '/dashboard/admin/agenda-imobiliaria'], ['Materiais da construtora', '/dashboard/admin/materiais-construtora'], ['Documentos', '/dashboard/admin/documentos']] },
  { grupo: 'Configurações', itens: [['Funil e cadências', '/dashboard/admin/funil-vendas'], ['Roteiro da ligação', '/dashboard/admin/ligacao-ativa']] },
];

// ── Bonecos ──────────────────────────────────────────────────────────────────
export type Extra = 'nenhum' | 'capacete' | 'bone' | 'oculos' | 'barba' | 'coroa' | 'palha' | 'cartola' | 'antena';
export type Roupa = 'camiseta' | 'polo' | 'florida' | 'moletom' | 'vestido' | 'social' | 'terno';
/** As roupas do quiosque. A camiseta é a de todo mundo; o resto se compra com moeda. */
export const ROUPAS: { id: Roupa; nome: string }[] = [
  { id: 'camiseta', nome: 'Camiseta' }, { id: 'polo', nome: 'Camisa polo' }, { id: 'florida', nome: 'Camisa florida' }, { id: 'moletom', nome: 'Moletom' },
  { id: 'vestido', nome: 'Vestido' }, { id: 'social', nome: 'Social com gravata' }, { id: 'terno', nome: 'Terno' },
];
export interface Visual { pele: string; cabelo: string; camisa: string; calca?: string; corte: number; extra: Extra; /** comprados no quiosque */ patinete?: string; rastro?: string; roupa?: Roupa }
export const PELES = ['#ffdcc0', '#f0b98f', '#c98a5e', '#8a5636', '#5e3823'];
export const CABELOS = ['#241c24', '#6b4226', '#c8954e', '#d9d3ca', '#a94a2c', '#6d5fa3'];
export const CAMISAS = ['#bf4a4d', '#d19a3e', '#3f8d83', '#4c7eab', '#8873a8', '#fff6ea', '#2d2a45'];
export const CORTES = ['Curto', 'Comprido', 'Coque', 'Raspado', 'Cacheado', 'Careca'];
export const EXTRAS: { id: Extra; nome: string }[] = [
  { id: 'nenhum', nome: 'Nada' }, { id: 'capacete', nome: 'Capacete' }, { id: 'bone', nome: 'Boné' }, { id: 'oculos', nome: 'Óculos' }, { id: 'barba', nome: 'Barba' },
];
export const VISUAL_JANETE: Visual = { pele: '#eebb94', cabelo: '#a94a2c', camisa: '#2d2a45', calca: '#4b5062', corte: 2, extra: 'oculos' };
export const VISUAL_PADRAO: Visual = { pele: PELES[1], cabelo: CABELOS[0], camisa: CAMISAS[0], corte: 0, extra: 'capacete' };

/** Aparência fixa por pessoa enquanto ela não escolhe a sua */
export function visualDe(chave: string): Visual {
  let h = 7;
  for (let i = 0; i < chave.length; i++) h = (h * 31 + chave.charCodeAt(i)) >>> 0;
  return {
    pele: PELES[h % PELES.length], cabelo: CABELOS[(h >>> 3) % 4], camisa: CAMISAS[(h >>> 6) % 6],
    corte: (h >>> 9) % 5, extra: (['nenhum', 'nenhum', 'bone', 'oculos', 'barba'] as const)[(h >>> 12) % 5],
  };
}
/** O que vem do banco pode estar velho ou quebrado: só passa o que é válido */
export function visualValido(v: unknown): Visual | null {
  const x = v as Partial<Visual> | null;
  const cor = (c: unknown) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  if (!x || !cor(x.pele) || !cor(x.cabelo) || !cor(x.camisa)) return null;
  const extra = (['nenhum', 'capacete', 'bone', 'oculos', 'barba', 'coroa', 'palha', 'cartola', 'antena'] as Extra[]).includes(x.extra as Extra) ? (x.extra as Extra) : 'nenhum';
  const roupa = ROUPAS.some((r) => r.id === x.roupa && r.id !== 'camiseta') ? x.roupa : undefined;
  return { pele: x.pele!, cabelo: x.cabelo!, camisa: x.camisa!, corte: Math.max(0, Math.min(5, Number(x.corte) || 0)), extra, ...(cor(x.patinete) ? { patinete: x.patinete } : {}), ...(cor(x.rastro) ? { rastro: x.rastro } : {}), ...(roupa ? { roupa } : {}) };
}
